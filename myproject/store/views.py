import base64
import hashlib
import hmac
import json
import urllib.error
import urllib.request

from rest_framework import viewsets, generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser, BasePermission
from rest_framework.parsers import JSONParser
from django.shortcuts import get_object_or_404
from django.contrib.auth.hashers import check_password, make_password
from django.db.models import Avg
from django.db import transaction
from datetime import datetime, timedelta
from decimal import Decimal
import jwt
from django.conf import settings
from django.utils import timezone

from .models import *
from .serializers import *
from . import email_service
from .authentication import JWTAuthenticationAllowUnverified
from .pricing import PricingError, price_order
from .maintenance import expire_unpaid_orders

# --- Auth Views (Matching Schema) ---

class IsStoreAdmin(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.is_staff or user.is_superuser or getattr(user, 'role', '') == 'admin')
        )

def create_access_token(user_id):
    expire = datetime.utcnow() + timedelta(days=30)
    payload = {"sub": str(user_id), "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")

class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        phone = request.data.get('phone')
        password = request.data.get('password')
        
        try:
            user = User.objects.get(phone=phone)
        except User.DoesNotExist:
            return Response({"detail": "Incorrect phone number or password."}, status=status.HTTP_401_UNAUTHORIZED)
            
        if not user.check_password(password):
            return Response({"detail": "Incorrect phone number or password."}, status=status.HTTP_401_UNAUTHORIZED)
            
        if not user.is_email_verified:
            return Response({"detail": "Please verify your email before logging in"}, status=status.HTTP_403_FORBIDDEN)
            
        token = create_access_token(user.id)
        return Response({
            "user": UserSerializer(user).data,
            "token": token
        })


EMAIL_SEND_FAILED = "We couldn't send the verification email right now. Please try again in a few minutes."


class RegisterView(APIView):
    """POST /api/auth/register — Store pending registration and send OTP.
    The actual User account is ONLY created after OTP verification."""
    permission_classes = [AllowAny]

    def post(self, request):
        user_email = request.data.get('email', '').strip()
        user_phone = request.data.get('phone', '').strip()
        user_name = request.data.get('name', '').strip()
        user_password = request.data.get('password', '')

        if not user_email:
            return Response({"detail": "Email is required"}, status=status.HTTP_400_BAD_REQUEST)
        if not user_phone:
            return Response({"detail": "Phone is required"}, status=status.HTTP_400_BAD_REQUEST)
        if not user_password:
            return Response({"detail": "Password is required"}, status=status.HTTP_400_BAD_REQUEST)
        if len(user_password) < 8:
            return Response({"detail": "Password must be at least 8 characters."}, status=status.HTTP_400_BAD_REQUEST)

        # Block if email/phone already belongs to an existing user
        if User.objects.filter(email=user_email).exists():
            return Response({"detail": "Email is already registered"}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(phone=user_phone).exists():
            return Response({"detail": "Phone number already registered"}, status=status.HTTP_400_BAD_REQUEST)

        if not email_service.email_configured():
            # No email service is configured, so a code could never arrive.
            # Skip verification and create the account straight away (the JWT
            # auth and LoginView reject unverified users, so mark it verified).
            user = User(
                username=user_phone,
                phone=user_phone,
                name=user_name,
                email=user_email,
                role='user',
                is_email_verified=True,
            )
            user.set_password(user_password)
            user.save()
            PendingRegistration.objects.filter(email=user_email).delete()
            PendingRegistration.objects.filter(phone=user_phone).delete()
            return Response({
                "detail": "Account created.",
                "email_verification_required": False,
                "user": UserSerializer(user).data,
                "token": create_access_token(user.id),
            }, status=status.HTTP_201_CREATED)

        # Remove any stale pending registrations for this email/phone
        PendingRegistration.objects.filter(email=user_email).delete()
        PendingRegistration.objects.filter(phone=user_phone).delete()

        # Hash the password and store pending data — NO User created yet
        otp_code = email_service.generate_otp()
        import hashlib
        otp_hash = hashlib.sha256(otp_code.encode()).hexdigest()

        pending = PendingRegistration.objects.create(
            name=user_name,
            phone=user_phone,
            email=user_email,
            password_hash=make_password(user_password),
            otp_hash=otp_hash,
        )

        sent = email_service.send_verification_otp(
            user_name=user_name,
            to_email=user_email,
            otp=otp_code,
        )
        if not sent:
            pending.delete()
            return Response({"detail": EMAIL_SEND_FAILED}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        return Response({
            "message": "OTP sent successfully",
            "email_verification_required": True,
        })


class VerifyEmailView(APIView):
    """POST /api/auth/verify-email — Validate OTP and CREATE the user account."""
    permission_classes = [AllowAny]

    def post(self, request):
        email_addr = str(request.data.get('email', '')).strip()
        otp_input = str(request.data.get('otp', '')).strip()

        if not email_addr or not otp_input:
            return Response({"detail": "Email and OTP are required"}, status=status.HTTP_400_BAD_REQUEST)

        # Find the pending registration
        pending = PendingRegistration.objects.filter(email=email_addr).order_by('-created_at').first()
        if not pending:
            return Response({"detail": "No pending registration found. Please register again."},
                            status=status.HTTP_404_NOT_FOUND)

        if pending.is_expired():
            pending.delete()
            return Response({"detail": "OTP has expired. Please register again."},
                            status=status.HTTP_400_BAD_REQUEST)

        if not pending.check_otp(otp_input):
            return Response({"detail": "Invalid OTP. Please try again."},
                            status=status.HTTP_400_BAD_REQUEST)

        # Double-check email/phone not taken (race condition guard)
        if User.objects.filter(email=email_addr).exists():
            pending.delete()
            return Response({"detail": "Email is already registered"}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(phone=pending.phone).exists():
            pending.delete()
            return Response({"detail": "Phone number already registered"}, status=status.HTTP_400_BAD_REQUEST)

        # NOW create the real user account
        user = User(
            username=pending.phone,
            phone=pending.phone,
            name=pending.name,
            email=pending.email,
            password=pending.password_hash,   # already hashed by make_password
            is_email_verified=True,
            role='user',
        )
        user.save()

        # Clean up pending record
        PendingRegistration.objects.filter(email=email_addr).delete()

        # Send welcome email
        email_service.send_welcome_email(
            user_name=user.name,
            to_email=user.email or '',
        )

        token = create_access_token(user.id)
        return Response({
            "detail": "Email verified successfully!",
            "user": UserSerializer(user).data,
            "token": token,
        })


class ResendOTPView(APIView):
    """POST /api/auth/resend-otp — Resend a new OTP for a pending registration."""
    permission_classes = [AllowAny]

    def post(self, request):
        email_addr = str(request.data.get('email', '')).strip()
        if not email_addr:
            return Response({"detail": "Email is required"}, status=status.HTTP_400_BAD_REQUEST)

        if not email_service.email_configured():
            return Response({"detail": "Email verification isn't available right now."},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)

        pending = PendingRegistration.objects.filter(email=email_addr).order_by('-created_at').first()
        if not pending:
            return Response({"detail": "No pending registration found. Please register again."},
                            status=status.HTTP_404_NOT_FOUND)

        # Generate new OTP and reset the timestamp
        otp_code = email_service.generate_otp()
        import hashlib
        from django.utils import timezone
        pending.otp_hash = hashlib.sha256(otp_code.encode()).hexdigest()
        pending.created_at = timezone.now()
        pending.save(update_fields=['otp_hash', 'created_at'])

        sent = email_service.send_verification_otp(
            user_name=pending.name,
            to_email=pending.email,
            otp=otp_code,
        )
        if not sent:
            return Response({"detail": EMAIL_SEND_FAILED}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"detail": "A new OTP has been sent to your email."})


# --- User Profile Views ---

class UserMeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

class ChangePasswordView(APIView):
    """POST {current_password, new_password}: change the signed-in user's password."""
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def post(self, request):
        current = request.data.get('current_password') or ''
        new = request.data.get('new_password') or ''
        if not request.user.check_password(current):
            return Response({"detail": "Current password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
        if len(new) < 8:
            return Response({"detail": "New password must be at least 8 characters."}, status=status.HTTP_400_BAD_REQUEST)
        if new == current:
            return Response({"detail": "New password must be different from the current one."}, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(new)
        request.user.save(update_fields=['password'])
        return Response({"detail": "Password updated."})


RESET_CODE_SENT = ("If an account with that phone number has an email address, "
                   "we've sent a 6-digit code to it.")
RESET_CODE_INVALID = "That code is wrong or has expired. Please request a new one."


def _latest_reset_otp(user):
    return user.password_reset_otps.filter(used=False).order_by('-created_at').first()


class ForgotPasswordView(APIView):
    """POST {phone}: email a password-reset code to the account's address.

    Always answers the same way, so it can't be used to find out which phone
    numbers have accounts. A new code is sent at most once a minute."""
    permission_classes = [AllowAny]
    authentication_classes = []
    parser_classes = [JSONParser]

    def post(self, request):
        phone = str(request.data.get('phone') or '').strip()
        if not phone:
            return Response({"detail": "Please enter your phone number."}, status=status.HTTP_400_BAD_REQUEST)
        if not email_service.email_configured():
            return Response({"detail": "Password reset by email isn't available yet. "
                                       "Please contact the store to reset your password."},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)

        user = User.objects.filter(phone=phone, is_active=True).first()
        if user and user.email:
            latest = _latest_reset_otp(user)
            if not latest or timezone.now() - latest.created_at >= timedelta(seconds=60):
                user.password_reset_otps.filter(used=False).update(used=True)
                code = email_service.generate_otp()
                PasswordResetOTP.objects.create(user=user, otp_hash=hashlib.sha256(code.encode()).hexdigest())
                email_service.send_password_reset_otp(user_name=user.name or 'there', to_email=user.email, otp=code)
        return Response({"detail": RESET_CODE_SENT})


class ResetPasswordView(APIView):
    """POST {phone, otp, new_password}: set a new password with an emailed code."""
    permission_classes = [AllowAny]
    authentication_classes = []
    parser_classes = [JSONParser]

    def post(self, request):
        phone = str(request.data.get('phone') or '').strip()
        code = str(request.data.get('otp') or '').strip()
        new = request.data.get('new_password') or ''
        if not phone or not code:
            return Response({"detail": "Please enter your phone number and the code from the email."},
                            status=status.HTTP_400_BAD_REQUEST)
        if len(new) < 8:
            return Response({"detail": "New password must be at least 8 characters."},
                            status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(phone=phone, is_active=True).first()
        otp = _latest_reset_otp(user) if user else None
        if not otp or otp.is_expired() or otp.attempts >= PasswordResetOTP.MAX_ATTEMPTS:
            return Response({"detail": RESET_CODE_INVALID}, status=status.HTTP_400_BAD_REQUEST)
        if not otp.check_otp(code):
            otp.attempts += 1
            otp.save(update_fields=['attempts'])
            left = PasswordResetOTP.MAX_ATTEMPTS - otp.attempts
            if left <= 0:
                return Response({"detail": RESET_CODE_INVALID}, status=status.HTTP_400_BAD_REQUEST)
            return Response({"detail": f"Incorrect code. {left} attempt{'s' if left != 1 else ''} left."},
                            status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            otp.used = True
            otp.save(update_fields=['used'])
            user.set_password(new)
            # The code arrived by email, so the address is proven.
            user.is_email_verified = True
            user.save(update_fields=['password', 'is_email_verified'])
        return Response({"detail": "Your password has been reset. You can now log in."})


class UserUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        user = request.user
        email_changed = False
        new_email = None

        # Update name if provided
        if 'name' in request.data:
            user.name = request.data['name']

        # Update phone if provided
        if 'phone' in request.data:
            if request.data['phone'] != user.phone and User.objects.filter(phone=request.data['phone']).exists():
                return Response({"detail": "Phone number already in use"}, status=status.HTTP_400_BAD_REQUEST)
            user.phone = request.data['phone']

        # Handle email change — requires re-verification
        if 'email' in request.data:
            new_email = request.data['email'].strip()
            if new_email != user.email:
                if User.objects.filter(email=new_email).exclude(id=user.id).exists():
                    return Response({"detail": "Email address already in use"}, status=status.HTTP_400_BAD_REQUEST)
                user.email = new_email
                if email_service.email_configured():
                    user.is_email_verified = False
                    email_changed = True
                # Without an email service no code could arrive, so keep the
                # new address and leave verification as it was (no lockout).

        user.save()

        # If email changed, send verification OTP
        if email_changed and new_email:
            # Invalidate old OTPs
            EmailVerificationOTP.objects.filter(user=user, used=False).update(used=True)

            otp_code = email_service.generate_otp()
            import hashlib
            otp_hash = hashlib.sha256(otp_code.encode()).hexdigest()
            EmailVerificationOTP.objects.create(user=user, otp_hash=otp_hash)
            email_service.send_verification_otp(
                user_name=user.name,
                to_email=new_email,
                otp=otp_code,
            )
            return Response({
                "user": UserSerializer(user).data,
                "email_verification_required": True,
                "detail": "A verification OTP has been sent to your new email address.",
            })

        return Response(UserSerializer(user).data)


class VerifyEmailChangeView(APIView):
    """POST /api/auth/verify-email-change — Verify OTP after an email change. Requires authentication."""
    authentication_classes = [JWTAuthenticationAllowUnverified]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        email_addr = str(request.data.get('email', '')).strip()
        otp_input = str(request.data.get('otp', '')).strip()

        if not email_addr or not otp_input:
            return Response({"detail": "Email and OTP are required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email_addr)
        except User.DoesNotExist:
            return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)

        # Only allow the authenticated user to verify their own new email
        if user.id != request.user.id:
            return Response({"detail": "Not allowed"}, status=status.HTTP_403_FORBIDDEN)

        # Get the latest unused OTP for this user
        otp_obj = (
            EmailVerificationOTP.objects
            .filter(user=user, used=False)
            .order_by('-created_at')
            .first()
        )

        if not otp_obj:
            return Response({"detail": "No pending OTP found. Please request a new one."},
                            status=status.HTTP_400_BAD_REQUEST)

        if otp_obj.is_expired():
            return Response({"detail": "OTP has expired. Please request a new one."},
                            status=status.HTTP_400_BAD_REQUEST)

        if not otp_obj.check_otp(otp_input):
            return Response({"detail": "Invalid OTP. Please try again."},
                            status=status.HTTP_400_BAD_REQUEST)

        # Mark OTP as used and user as verified
        otp_obj.used = True
        otp_obj.save()
        user.is_email_verified = True
        user.save()

        token = create_access_token(user.id)
        return Response({
            "detail": "Email verified successfully!",
            "user": UserSerializer(user).data,
            "token": token,
        })


# --- Product Catalog Views ---

class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.select_related('parent').order_by('parent_id', 'name')
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    pagination_class = None

class CategoryDetailView(generics.RetrieveAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    lookup_field = 'id'
    permission_classes = [AllowAny]

class BrandListView(generics.ListAPIView):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [AllowAny]
    pagination_class = None

class ProductListView(generics.ListCreateAPIView):
    queryset = Product.objects.select_related('category', 'brand').prefetch_related('reviews')
    serializer_class = ProductSerializer
    
    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsStoreAdmin()]
        return [AllowAny()]

class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.select_related('category', 'brand').prefetch_related('reviews')
    serializer_class = ProductSerializer
    lookup_field = 'slug'
    permission_classes = [AllowAny]

class ProductAdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Product.objects.select_related('category', 'brand').prefetch_related('reviews')
    serializer_class = ProductSerializer
    lookup_field = 'id'
    
    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsStoreAdmin()]
        return [AllowAny()]

class ProductReviewCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def post(self, request, slug):
        product = get_object_or_404(Product, slug=slug)
        rating = request.data.get('rating')
        comment = str(request.data.get('comment', '')).strip()

        try:
            rating = Decimal(str(rating))
        except (TypeError, ValueError, Exception):
            return Response({"detail": "Please choose a valid rating"}, status=status.HTTP_400_BAD_REQUEST)

        if rating < 1 or rating > 5:
            return Response({"detail": "Rating must be between 1 and 5"}, status=status.HTTP_400_BAD_REQUEST)

        if not comment:
            return Response({"detail": "Please write a short review"}, status=status.HTTP_400_BAD_REQUEST)

        review = Review.objects.create(
            user=request.user,
            product=product,
            user_name=request.user.name,
            rating=rating,
            comment=comment,
        )

        product.rating_average = float(
            Review.objects
            .filter(product=product)
            .aggregate(Avg('rating'))['rating__avg'] or 0
        )
        product.save(update_fields=['rating_average'])

        return Response(PublicReviewSerializer(review).data, status=status.HTTP_201_CREATED)


# --- Order Views ---

ONLINE = 'online'
COD = 'cod'
ALLOWED_PAYMENT_METHODS = (ONLINE, COD)
# Statuses that mean "goods have left / reached the customer".
FULFILMENT_STATUSES = ('shipped', 'out_for_delivery', 'delivered')


def _request_dict(request):
    """request.data as a dict ({} for a JSON array or other junk body)."""
    return request.data if isinstance(request.data, dict) else {}


def _pick(data, snake, camel):
    """These views use the plain JSONParser, so keys arrive exactly as the
    client sent them. Accept both snake_case and camelCase."""
    value = data.get(snake)
    return data.get(camel) if value is None else value


def _address_snapshot(address):
    return {
        'name': address.name,
        'email': address.email,
        'contact_no': address.contact_no,
        'alt_contact_no': address.alt_contact_no,
        'line1': address.line1,
        'line2': address.line2,
        'locality': address.locality,
        'city': address.city,
        'state': address.state,
        'postal_code': address.postal_code,
        'country': address.country,
        'address_type': address.address_type,
        'is_default': address.is_default,
    }


class OrderQuoteView(APIView):
    """POST /api/orders/quote: price a cart (and optional coupon) on the server.

    Body: {"items": [{"product_id": 1, "quantity": 2, "size": "M"}], "coupon_code": "CRYSTAL10"}
    Uses the same pricing helper as order creation, so the quoted total is
    exactly what the order will be created with (and what Razorpay charges).
    Read-only, so anonymous callers are allowed.
    """
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]

    def post(self, request):
        data = _request_dict(request)
        try:
            quote = price_order(data.get('items'), _pick(data, 'coupon_code', 'couponCode'))
        except PricingError as err:
            return Response({"detail": str(err)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(quote.as_dict())


class OrderListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def get(self, request):
        expire_unpaid_orders()
        # Return only the authenticated user's orders (all for admin)
        if request.user.role == 'admin':
            orders = Order.objects.all().order_by('-created_at')
        else:
            orders = Order.objects.filter(user=request.user).order_by('-created_at')
        serializer = OrderSerializer(orders, many=True)
        return Response(serializer.data)

    def post(self, request):
        data = _request_dict(request)

        try:
            address_id = int(_pick(data, 'address_id', 'addressId'))
        except (TypeError, ValueError):
            return Response({"detail": "A valid address_id is required"}, status=status.HTTP_400_BAD_REQUEST)
        address = get_object_or_404(Address, id=address_id, user=request.user)

        payment_method = _pick(data, 'payment_method', 'paymentMethod') or ONLINE
        if payment_method not in ALLOWED_PAYMENT_METHODS:
            return Response(
                {"detail": "payment_method must be 'online' or 'cod'"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        is_cod = payment_method == COD
        coupon_code = _pick(data, 'coupon_code', 'couponCode')

        # Totals, discount and stock all come from the server. Anything the
        # client sends for subtotal/tax/total/discount/payment_status is ignored.
        try:
            with transaction.atomic():
                # Locks the product rows; lines are merged by product and size,
                # and stock is checked on each product's combined quantity
                # across all its sizes. Sizes are validated against the
                # product's "Sizes" specification (see pricing.py).
                quote = price_order(data.get('items'), coupon_code, lock=True)

                order = Order.objects.create(
                    user=request.user,
                    payment_method=payment_method,
                    # Online orders stay 'pending' until PaymentVerifyView sees a
                    # valid payment. COD is paid on delivery, so the order can be
                    # processed now while payment_status stays 'pending'.
                    status='processing' if is_cod else 'pending',
                    payment_status='pending',
                    subtotal=quote.subtotal,
                    tax=quote.tax,
                    shipping_cost=quote.shipping,
                    discount=quote.discount,
                    coupon_code=quote.coupon_code,
                    total=quote.total,
                    shipping_address_snapshot=_address_snapshot(address),
                )

                for product, ordered_qty, unit_price, size in quote.lines:
                    OrderItem.objects.create(
                        order=order,
                        product=product,
                        name=product.name,
                        size=size,
                        price=unit_price,
                        quantity=ordered_qty,
                        image=product.images[0] if product.images else '',
                    )
                    # COD takes stock now. Online orders take stock only when the
                    # payment is verified (see PaymentVerifyView), so an abandoned
                    # online order never holds stock.
                    if is_cod:
                        product.quantity -= ordered_qty  # checked under lock above
                        product.in_stock = product.quantity > 0
                        product.save(update_fields=['quantity', 'in_stock'])
        except PricingError as err:
            return Response({"detail": str(err)}, status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        if is_cod and user.email:
            email_service.send_order_placed(
                user_name=user.name,
                to_email=user.email,
                order=order,
            )

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class AdminOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsStoreAdmin]
    pagination_class = None

    def get_queryset(self):
        expire_unpaid_orders()
        return Order.objects.all().order_by('-created_at')


class OrderStatusUpdateView(APIView):
    """PATCH /api/orders/<id>/status  — Admin updates order status + notifies user by email."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, order_id):
        if request.user.role != 'admin':
            return Response({"detail": "Admin access required"}, status=status.HTTP_403_FORBIDDEN)

        order = get_object_or_404(Order, id=order_id)
        new_status = request.data.get('status')
        tracking_number = request.data.get('tracking_number')

        valid_statuses = ['pending', 'processing', 'on_hold', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned']
        if new_status not in valid_statuses:
            return Response(
                {"detail": f"Invalid status. Must be one of: {', '.join(valid_statuses)}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Prepaid orders must not leave the warehouse unpaid. COD is the only
        # method that is legitimately unpaid until delivery.
        if (
            new_status in FULFILMENT_STATUSES
            and order.payment_method != COD
            and order.payment_status != 'paid'
        ):
            return Response(
                {"detail": f"Order #{order.id} has not been paid yet, so it can't be marked "
                           f"'{new_status}'. Only paid online orders (or COD orders) can be shipped."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order.status = new_status
        if tracking_number:
            order.tracking_number = tracking_number
        order.save()

        # Send status update email
        user = order.user
        if user.email:
            email_service.send_order_status_update(
                user_name=user.name,
                to_email=user.email,
                order=order,
            )

        return Response(OrderSerializer(order).data)


# --- Payment Views ---

class PaymentCreateOrderView(APIView):
    """Creates a Razorpay order for one of the caller's unpaid online orders.

    The amount is always derived from the server-side Order.total, and the
    Razorpay order id is stored on the Order so PaymentVerifyView can check
    that a payment belongs to this order (C1).
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def post(self, request):
        """Expects { order_id }."""
        data = _request_dict(request)
        try:
            order_id = int(_pick(data, 'order_id', 'orderId'))
        except (TypeError, ValueError):
            return Response({"detail": "order_id is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Only allow the order owner
        order = get_object_or_404(Order, id=order_id, user=request.user)

        if order.payment_method != ONLINE:
            return Response({"detail": "This order is not an online-payment order"}, status=status.HTTP_400_BAD_REQUEST)
        if order.payment_status == 'paid':
            return Response({"detail": "This order has already been paid"}, status=status.HTTP_400_BAD_REQUEST)
        if order.status != 'pending':
            return Response(
                {"detail": f"This order can no longer be paid (status: {order.status})"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            return Response({"detail": "Razorpay keys are not configured"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Convert to paise (Razorpay uses smallest currency unit)
        amount_paise = int((order.total * 100).quantize(Decimal('1')))

        payload = json.dumps({
            'amount': amount_paise,
            'currency': 'INR',
            'payment_capture': 1,
            'receipt': f'order_{order.id}',
            'notes': {'order_id': str(order.id)},
        }).encode('utf-8')

        auth_value = base64.b64encode(
            f"{settings.RAZORPAY_KEY_ID}:{settings.RAZORPAY_KEY_SECRET}".encode('utf-8')
        ).decode('utf-8')
        req = urllib.request.Request(
            'https://api.razorpay.com/v1/orders',
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Basic {auth_value}',
            }
        )

        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                response_data = json.loads(response.read().decode('utf-8'))
        except urllib.error.HTTPError as err:
            # Don't pass Razorpay's status through: a 401 from Razorpay (bad
            # keys) would look like "your session expired" to the frontend.
            error_body = err.read().decode('utf-8', errors='replace')
            try:
                error_data = json.loads(error_body)
            except Exception:
                error_data = {'detail': error_body}
            return Response(
                {'detail': 'Payment provider rejected the request', 'provider_error': error_data},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except Exception:
            return Response({'detail': 'Could not reach the payment provider'}, status=status.HTTP_502_BAD_GATEWAY)

        razorpay_order_id = response_data.get('id') if isinstance(response_data, dict) else None
        if not razorpay_order_id or response_data.get('amount') != amount_paise:
            return Response({'detail': 'Unexpected response from the payment provider'}, status=status.HTTP_502_BAD_GATEWAY)

        # Bind the Razorpay order to our order. A retry (customer closed the
        # popup and tried again) replaces the previous Razorpay order id.
        updated = Order.objects.filter(
            pk=order.pk, payment_status='pending', status='pending',
        ).update(razorpay_order_id=razorpay_order_id, updated_at=timezone.now())
        if not updated:
            return Response({'detail': 'This order can no longer be paid'}, status=status.HTTP_409_CONFLICT)

        # key_id is Razorpay's public key; the browser needs it to open the
        # payment window, so the site doesn't need it baked in at build time.
        return Response({'order': response_data, 'key_id': settings.RAZORPAY_KEY_ID}, status=status.HTTP_201_CREATED)


class PaymentVerifyView(APIView):
    """Verifies a Razorpay payment for one of the caller's orders and marks it paid.

    Checks, in order:
      1. the Razorpay signature over "<razorpay_order_id>|<payment_id>";
      2. that razorpay_order_id is the Razorpay order PaymentCreateOrderView
         created for THIS order (otherwise a cheap order's signature could pay
         for an expensive one, C1);
      3. idempotency: an already-paid order returns 200 without touching stock.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def post(self, request):
        data = _request_dict(request)
        payment_id = data.get('razorpay_payment_id')
        razorpay_order_id = data.get('razorpay_order_id')
        signature = data.get('razorpay_signature')
        our_order_id = data.get('order_id')  # our DB order id

        fields = (payment_id, razorpay_order_id, signature)
        if not all(isinstance(v, str) and v for v in fields) or our_order_id in (None, ''):
            return Response({"success": False, "detail": "Missing payment verification fields"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            our_order_id = int(our_order_id)
        except (TypeError, ValueError):
            return Response({"success": False, "detail": "Invalid order_id"}, status=status.HTTP_400_BAD_REQUEST)

        if not settings.RAZORPAY_KEY_SECRET:
            return Response({"detail": "Razorpay key secret is not configured"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        expected_signature = hmac.new(
            settings.RAZORPAY_KEY_SECRET.encode('utf-8'),
            f"{razorpay_order_id}|{payment_id}".encode('utf-8'),
            hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected_signature.encode('utf-8'), signature.encode('utf-8')):
            return Response({'success': False, 'detail': 'Invalid payment signature'}, status=status.HTTP_400_BAD_REQUEST)

        hold_detail = None
        with transaction.atomic():
            try:
                order = Order.objects.select_for_update().get(id=our_order_id, user=request.user)
            except Order.DoesNotExist:
                return Response({'success': False, 'detail': 'Order not found'}, status=status.HTTP_404_NOT_FOUND)

            if not order.razorpay_order_id or not hmac.compare_digest(
                order.razorpay_order_id.encode('utf-8'), razorpay_order_id.encode('utf-8')
            ):
                return Response(
                    {'success': False, 'detail': 'This payment does not belong to this order'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if order.payment_status == 'paid':
                # Already verified (double submit / retry): nothing to do.
                return Response({'success': True, 'order': OrderSerializer(order).data})

            # Stock for online orders is taken here, not at order creation.
            needed = {}
            for item in order.items.all():
                if item.product_id:
                    needed[item.product_id] = needed.get(item.product_id, 0) + item.quantity
            products = {
                p.id: p
                for p in Product.objects.select_for_update().filter(id__in=needed).order_by('id')
            }
            short = [
                products[pid].name for pid, qty in needed.items()
                if pid in products and qty > products[pid].quantity
            ]

            # The money has been taken, so the payment is always recorded as
            # paid. If the order can't be fulfilled as-is, we never drive stock
            # negative; instead the order goes to 'on_hold' WITHOUT taking any
            # stock, and an admin must restock (then move it to 'processing')
            # or refund it. That happens when:
            #   - stock ran out between checkout and payment, or
            #   - the order was already cancelled (e.g. expired by
            #     expire_unpaid_orders) when the payment arrived.
            order.payment_status = 'paid'
            order.razorpay_payment_id = payment_id
            if order.status == 'cancelled':
                order.status = 'on_hold'
                hold_detail = ("Payment received, but this order had already been cancelled. "
                               "Our team will contact you to fulfil or refund it.")
            elif short:
                order.status = 'on_hold'
                hold_detail = ("Payment received, but these items are now out of stock: "
                               + ", ".join(short) + ". Our team will contact you to fulfil or refund it.")
            else:
                for pid, qty in needed.items():
                    product = products.get(pid)
                    if product is None:
                        continue
                    product.quantity -= qty
                    product.in_stock = product.quantity > 0
                    product.save(update_fields=['quantity', 'in_stock'])
                order.status = 'processing'
            order.save(update_fields=['payment_status', 'razorpay_payment_id', 'status', 'updated_at'])

        if hold_detail:
            return Response({
                'success': True,
                'on_hold': True,
                'detail': hold_detail,
                'order': OrderSerializer(order).data,
            })

        if order.user.email:
            email_service.send_order_placed(
                user_name=order.user.name,
                to_email=order.user.email,
                order=order,
            )
        return Response({'success': True, 'order': OrderSerializer(order).data})


# --- User & List Views ---

class UserOrderListView(generics.ListAPIView):
    """Returns orders scoped to the requesting user (admin can query any user_id)."""
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer
    pagination_class = None

    def get_queryset(self):
        expire_unpaid_orders()
        if self.request.user.role == 'admin':
            return Order.objects.filter(user_id=self.kwargs['user_id']).order_by('-created_at')
        return Order.objects.filter(user=self.request.user).order_by('-created_at')

class NotificationListView(generics.ListAPIView):
    """Returns only the authenticated user's own notifications."""
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationSerializer
    pagination_class = None

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

class UserListView(generics.ListAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    pagination_class = None
    permission_classes = [IsAdminUser]

class UserDetailView(generics.RetrieveAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    lookup_field = 'id'
    permission_classes = [IsAdminUser]


# --- Admin Sources ---

class AdminReviewListView(generics.ListAPIView):
    serializer_class = AdminReviewSerializer
    permission_classes = [IsStoreAdmin]
    pagination_class = None

    def get_queryset(self):
        return Review.objects.select_related('user', 'product').order_by('-created_at')


class SupportTicketListCreateView(generics.ListCreateAPIView):
    serializer_class = SupportTicketSerializer
    pagination_class = None

    def get_permissions(self):
        if self.request.method == 'POST':
            return [AllowAny()]
        return [IsStoreAdmin()]

    def get_queryset(self):
        return SupportTicket.objects.select_related('user').order_by('-created_at')

    def perform_create(self, serializer):
        user = self.request.user if self.request.user and self.request.user.is_authenticated else None
        serializer.save(user=user)


class SupportTicketDetailView(generics.RetrieveUpdateAPIView):
    queryset = SupportTicket.objects.select_related('user')
    serializer_class = SupportTicketSerializer
    lookup_field = 'id'
    permission_classes = [IsStoreAdmin]


class AdminStoreSettingsView(APIView):
    permission_classes = [IsStoreAdmin]

    def get(self, request):
        latest_terms = Terms.objects.order_by('-updated_at').first()
        support_counts = {
            'open': SupportTicket.objects.filter(status='open').count(),
            'in_progress': SupportTicket.objects.filter(status='in_progress').count(),
            'resolved': SupportTicket.objects.filter(status='resolved').count(),
            'closed': SupportTicket.objects.filter(status='closed').count(),
        }

        return Response({
            'store': {
                'name': 'CrystalReadymade',
                'site_url': getattr(settings, 'SITE_URL', ''),
                'support_email': getattr(settings, 'DEFAULT_FROM_EMAIL', 'support@crystalreadymades.com'),
                'location': 'Aurangapura Rd, Gulmandi, Chhatrapati Sambhajinagar',
                'phone': '+91 91300 94080',
                'currency': 'INR',
            },
            'payment': {
                'provider': 'Razorpay',
                'configured': bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET),
                'key_id_present': bool(settings.RAZORPAY_KEY_ID),
            },
            'email': {
                'provider': getattr(settings, 'EMAIL_HOST', ''),
                'configured': bool(getattr(settings, 'EMAIL_HOST_USER', None) and getattr(settings, 'EMAIL_HOST_PASSWORD', None)),
                'from_email': getattr(settings, 'DEFAULT_FROM_EMAIL', ''),
            },
            'catalog': {
                'products': Product.objects.count(),
                'categories': Category.objects.count(),
                'brands': Brand.objects.count(),
                'hero_slides': HeroSlide.objects.count(),
            },
            'customers': {
                'total': User.objects.count(),
                'admins': User.objects.filter(role='admin').count(),
                'verified_email': User.objects.filter(is_email_verified=True).count(),
            },
            'orders': {
                'total': Order.objects.count(),
                'pending': Order.objects.filter(status='pending').count(),
                'processing': Order.objects.filter(status='processing').count(),
                'delivered': Order.objects.filter(status='delivered').count(),
                'cancelled': Order.objects.filter(status='cancelled').count(),
            },
            'support': {
                'total': SupportTicket.objects.count(),
                'by_status': support_counts,
            },
            'content': {
                'terms_updated_at': latest_terms.updated_at if latest_terms else None,
                'terms_preview': latest_terms.content[:240] if latest_terms else '',
                'hero_slides': HeroSlideSerializer(HeroSlide.objects.all(), many=True).data,
            },
        })
    
# --- Address CRUD ---

class AddressListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def post(self, request):
        serializer = AddressSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(UserSerializer(request.user).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class AddressDetailView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]

    def put(self, request, address_id):
        address = get_object_or_404(Address, id=address_id, user=request.user)
        serializer = AddressSerializer(address, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(UserSerializer(request.user).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, address_id):
        address = get_object_or_404(Address, id=address_id, user=request.user)
        address.delete()
        return Response(UserSerializer(request.user).data)

class AddressSetDefaultView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, address_id):
        address = get_object_or_404(Address, id=address_id, user=request.user)
        address.is_default = True
        address.save()
        return Response(UserSerializer(request.user).data)

class HeroSlideListView(APIView):
    permission_classes = [AllowAny]
    
    def get(self, request):
        slides = HeroSlide.objects.all()
        serializer = HeroSlideSerializer(slides, many=True)
        return Response(serializer.data)
