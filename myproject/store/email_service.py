"""
Crystal Readymade — Unified Email Service (Brevo HTTPS API or Zoho SMTP)
Handles all transactional emails: verification OTP, welcome, order events.
"""
import html
import json
import logging
import re
import secrets
import urllib.error
import urllib.request
from decimal import Decimal
from django.core.mail import EmailMultiAlternatives, get_connection
from django.conf import settings
from django.utils import timezone


# ─────────────────────────────────────────────
# OTP Generator
# ─────────────────────────────────────────────

def generate_otp(length=6):
    return f"{secrets.randbelow(1_000_000):06d}"


# ─────────────────────────────────────────────
# Delivery: Brevo HTTPS API, or Django's email backend (Zoho SMTP)
# ─────────────────────────────────────────────

logger = logging.getLogger('email_service')

BREVO_URL = 'https://api.brevo.com/v3/smtp/email'
SENDER_NAME = 'Crystal Readymade'
SEND_TIMEOUT = 10  # seconds


def email_provider():
    """Which way email goes out: 'brevo', 'smtp' or None (not configured).

    Render's free plan blocks outbound SMTP ports, so production needs Brevo
    (HTTPS). The test runner's in-memory backend counts as 'smtp' so tests
    exercise the Django-backend path without real network calls."""
    if getattr(settings, 'EMAIL_BACKEND', '').endswith('locmem.EmailBackend'):
        return 'smtp'
    if getattr(settings, 'BREVO_API_KEY', ''):
        return 'brevo'
    if getattr(settings, 'EMAIL_HOST_USER', None) and getattr(settings, 'EMAIL_HOST_PASSWORD', None):
        return 'smtp'
    return None


def email_configured() -> bool:
    return email_provider() is not None


def _send_brevo(to_email: str, subject: str, text_body: str, html_body: str):
    payload = {
        "sender": {"name": SENDER_NAME, "email": settings.DEFAULT_FROM_EMAIL},
        "to": [{"email": to_email}],
        "subject": subject,
        "htmlContent": html_body,
        "textContent": text_body,
    }
    req = urllib.request.Request(
        BREVO_URL,
        data=json.dumps(payload).encode('utf-8'),
        headers={
            'api-key': settings.BREVO_API_KEY,
            'accept': 'application/json',
            'content-type': 'application/json',
        },
        method='POST',
    )
    with urllib.request.urlopen(req, timeout=SEND_TIMEOUT) as resp:
        if not 200 <= resp.status < 300:
            raise RuntimeError(f"Brevo answered HTTP {resp.status}")


def _send_django(to_email: str, subject: str, text_body: str, html_body: str):
    connection = get_connection(timeout=getattr(settings, 'EMAIL_TIMEOUT', None) or SEND_TIMEOUT)
    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
        connection=connection,
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=False)


def _send(to_email: str, subject: str, text_body: str, html_body: str) -> bool:
    """Send one email. Returns True if it was handed to the provider.

    Returns False (never raises, never hangs past the timeout) when email isn't
    configured, the address is blank, or delivery fails."""
    if not to_email or not to_email.strip():
        return False
    provider = email_provider()
    if provider is None:
        logger.warning("Email to %s not sent: no email service configured", to_email)
        return False
    try:
        if provider == 'brevo':
            _send_brevo(to_email, subject, text_body, html_body)
        else:
            _send_django(to_email, subject, text_body, html_body)
        return True
    except Exception as e:
        detail = e
        if isinstance(e, urllib.error.HTTPError):
            try:
                detail = f"{e} {e.read()[:500]!r}"
            except Exception:
                pass
        logger.error("Email to %s via %s failed: %s", to_email, provider, detail)
        return False


# ─────────────────────────────────────────────
# Shared look: matches the website (cream background, white cards,
# brand pink #e05b7a, pink uppercase eyebrow, heading with a pink accent word)
# ─────────────────────────────────────────────

BRAND = '#e05b7a'
BRAND_SOFT = '#fdf1f4'
BRAND_LINE = '#f5d3dc'
INK = '#1f1b1c'
MUTED = '#6f6764'
FAINT = '#a39b97'
LINE = '#ebe3da'
CREAM = '#f6f1ea'
PANEL = '#faf7f3'
FONT = "'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
STORE_PHONE = '+91 91300 94080'
STORE_WHATSAPP = 'https://wa.me/919130094080'
STORE_EMAIL = 'support@crystalreadymades.com'
STORE_ADDRESS = 'Aurangpura Rd, Gulmandi, Chhatrapati Sambhajinagar'


def _site() -> str:
    return (getattr(settings, 'SITE_URL', '') or 'https://crystalreadymades.com').rstrip('/')


def _e(value) -> str:
    """Escape text that came from users or the database."""
    return html.escape(str(value if value is not None else ''), quote=True)


def _first_name(user_name: str) -> str:
    name = (user_name or '').strip()
    return name.split()[0] if name else 'there'


def _money(amount) -> str:
    try:
        value = Decimal(str(amount))
    except Exception:
        return f"₹{amount}"
    if value == value.to_integral_value():
        return f"₹{value:,.0f}"
    return f"₹{value:,.2f}"


def _email_image(path):
    """Email-safe (JPG/PNG) URL for a product image, or None.

    Site product images are WebP, which several mail apps can't show; small JPG
    copies live in /email/products/ on the website."""
    if not path:
        return None
    path = str(path)
    match = re.match(r'^(?:https?://[^/]+)?/images/products/([\w.-]+)\.webp$', path)
    if match:
        return f"{_site()}/email/products/{match.group(1)}.jpg"
    if re.search(r'\.(jpe?g|png|gif)$', path, re.I):
        return path if path.startswith('http') else f"{_site()}/{path.lstrip('/')}"
    return None


def _eyebrow(text: str) -> str:
    return (f'<p style="margin:0 0 10px;font-family:{FONT};font-size:12px;font-weight:600;'
            f'letter-spacing:2px;text-transform:uppercase;color:{BRAND};">{text}</p>')


def _heading(plain: str, accent: str = '') -> str:
    accent_html = f' <span style="color:{BRAND};">{accent}</span>' if accent else ''
    return (f'<h1 class="h1" style="margin:0 0 14px;font-family:{FONT};font-size:28px;line-height:1.2;'
            f'font-weight:700;letter-spacing:-0.5px;color:{INK};">{plain}{accent_html}</h1>')


def _para(text: str, margin: str = '0 0 16px', size: int = 15, color: str = MUTED) -> str:
    return (f'<p style="margin:{margin};font-family:{FONT};font-size:{size}px;line-height:1.65;'
            f'color:{color};">{text}</p>')


def _button(href: str, label: str) -> str:
    return f"""
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0;">
        <tr>
          <td align="center" bgcolor="{BRAND}" style="border-radius:999px;">
            <a href="{href}" target="_blank"
               style="display:inline-block;padding:14px 30px;font-family:{FONT};font-size:15px;font-weight:600;
                      color:#ffffff;text-decoration:none;border-radius:999px;">{label}&nbsp;&rarr;</a>
          </td>
        </tr>
      </table>"""


def _divider(margin: str = '28px 0') -> str:
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
            f'style="margin:{margin};"><tr><td style="border-top:1px solid {LINE};font-size:0;'
            f'line-height:0;">&nbsp;</td></tr></table>')


def _code_block(otp: str) -> str:
    return f"""
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 14px;">
        <tr>
          <td align="center" bgcolor="{BRAND_SOFT}"
              style="background:{BRAND_SOFT};border:1px solid {BRAND_LINE};border-radius:16px;padding:22px 12px 24px;">
            <p style="margin:0 0 8px;font-family:{FONT};font-size:11px;font-weight:600;letter-spacing:2px;
                      text-transform:uppercase;color:#a0566a;">Your code</p>
            <p class="code" style="margin:0;padding-left:12px;font-family:'SF Mono',Menlo,Consolas,'Courier New',monospace;
                      font-size:38px;line-height:1.1;font-weight:700;letter-spacing:12px;color:{INK};">{_e(otp)}</p>
          </td>
        </tr>
      </table>
      <p style="margin:0;text-align:center;font-family:{FONT};font-size:13px;line-height:1.6;color:{MUTED};">
        Expires in <strong style="color:{INK};">10 minutes</strong> &middot; Never share this code with anyone
      </p>"""


def _html_wrap(title: str, body_html: str, preheader: str = '') -> str:
    site = _site()
    year = timezone.now().year
    # Invisible preview text shown next to the subject in the inbox list.
    pre = (f'<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">'
           f'{_e(preheader)}{"&#8199;&#65279;&#847; " * 40}</div>') if preheader else ''
    link = f'color:{MUTED};text-decoration:none;font-weight:500;'
    return f"""<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>{_e(title)}</title>
  <style>
    @media (max-width: 620px) {{
      .card-pad {{ padding: 32px 24px 36px !important; }}
      .h1 {{ font-size: 24px !important; }}
      .code {{ font-size: 32px !important; letter-spacing: 8px !important; padding-left: 8px !important; }}
      .stack {{ display: block !important; width: 100% !important; }}
      .stack-gap {{ padding: 0 0 12px !important; }}
    }}
  </style>
</head>
<body style="margin:0;padding:0;background-color:{CREAM};-webkit-text-size-adjust:100%;">
  {pre}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{CREAM}" style="background-color:{CREAM};">
    <tr>
      <td align="center" style="padding:32px 12px 40px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">

          <!-- Card -->
          <tr>
            <td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid {LINE};border-radius:20px;overflow:hidden;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr><td height="4" bgcolor="{BRAND}" style="height:4px;background-color:{BRAND};font-size:0;line-height:0;">&nbsp;</td></tr>
                <tr>
                  <td align="center" style="padding:30px 24px 6px;">
                    <a href="{site}" target="_blank" style="text-decoration:none;">
                      <img src="{site}/email/logo.png" width="168" height="50" alt="Crystal Readymade"
                           style="display:block;width:168px;height:auto;border:0;outline:none;color:{BRAND};font-family:{FONT};font-size:22px;font-weight:700;" />
                    </a>
                  </td>
                </tr>
                <tr>
                  <td class="card-pad" style="padding:30px 44px 40px;font-family:{FONT};">
                    {body_html}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Help -->
          <tr>
            <td align="center" style="padding:26px 16px 0;font-family:{FONT};font-size:13px;line-height:1.6;color:{MUTED};">
              Questions? WhatsApp us at
              <a href="{STORE_WHATSAPP}" target="_blank" style="color:{BRAND};text-decoration:none;font-weight:600;">{STORE_PHONE}</a>
              or write to
              <a href="mailto:{STORE_EMAIL}" style="color:{BRAND};text-decoration:none;font-weight:600;">{STORE_EMAIL}</a>
            </td>
          </tr>

          <!-- Links -->
          <tr>
            <td align="center" style="padding:18px 16px 0;font-family:{FONT};font-size:13px;color:{FAINT};">
              <a href="{site}/products" target="_blank" style="{link}">Shop</a>
              &nbsp;&middot;&nbsp;
              <a href="{site}/school-uniforms" target="_blank" style="{link}">School uniforms</a>
              &nbsp;&middot;&nbsp;
              <a href="{site}/orders" target="_blank" style="{link}">My orders</a>
              &nbsp;&middot;&nbsp;
              <a href="{site}/faq" target="_blank" style="{link}">Help</a>
            </td>
          </tr>

          <!-- Address -->
          <tr>
            <td align="center" style="padding:16px 16px 0;font-family:{FONT};font-size:12px;line-height:1.7;color:{FAINT};">
              Crystal Readymade &middot; {STORE_ADDRESS}<br />
              &copy; {year} Crystal Readymade. All rights reserved.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""


# ─────────────────────────────────────────────
# Order helpers: progress tracker, item rows, totals, address
# ─────────────────────────────────────────────

ORDER_STEPS = ['Placed', 'Processing', 'Shipped', 'Delivered']
STATUS_STEP = {
    'pending': 0, 'placed': 0, 'confirmed': 0, 'paid': 0,
    'processing': 1, 'packed': 1,
    'shipped': 2, 'out_for_delivery': 2,
    'delivered': 3,
}


def _tracker(current: int) -> str:
    cells = []
    last = len(ORDER_STEPS) - 1
    for i, label in enumerate(ORDER_STEPS):
        done = i <= current
        dot_bg = BRAND if done else '#ffffff'
        dot_border = BRAND if done else '#d9d0c7'
        mark = '&#10003;' if i < current else ('&#9679;' if i == current else '&nbsp;')
        mark_color = '#ffffff' if done else '#d9d0c7'
        left = 'transparent' if i == 0 else (BRAND if i <= current else LINE)
        right = 'transparent' if i == last else (BRAND if i < current else LINE)
        weight = '700' if i == current else '500'
        color = INK if done else FAINT
        cells.append(f"""
          <td width="25%" align="center" valign="top">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td width="50%" style="padding-top:11px;"><div style="height:2px;line-height:2px;font-size:0;background:{left};">&nbsp;</div></td>
                <td>
                  <div style="width:20px;height:20px;line-height:20px;border-radius:50%;background:{dot_bg};
                              border:2px solid {dot_border};text-align:center;font-family:{FONT};font-size:11px;
                              font-weight:700;color:{mark_color};">{mark}</div>
                </td>
                <td width="50%" style="padding-top:11px;"><div style="height:2px;line-height:2px;font-size:0;background:{right};">&nbsp;</div></td>
              </tr>
            </table>
            <p style="margin:8px 0 0;font-family:{FONT};font-size:12px;font-weight:{weight};color:{color};">{label}</p>
          </td>""")
    return f"""
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px;">
        <tr>{''.join(cells)}</tr>
      </table>"""


def _meta_row(pairs) -> str:
    cells = ''.join(
        f"""<td class="stack stack-gap" valign="top" style="padding:0 12px 0 0;">
              <p style="margin:0 0 4px;font-family:{FONT};font-size:11px;font-weight:600;letter-spacing:1.5px;
                        text-transform:uppercase;color:{FAINT};">{label}</p>
              <p style="margin:0;font-family:{FONT};font-size:15px;font-weight:600;color:{INK};">{value}</p>
            </td>"""
        for label, value in pairs
    )
    return f"""
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PANEL}"
             style="background:{PANEL};border:1px solid {LINE};border-radius:14px;margin:24px 0 0;">
        <tr><td style="padding:16px 18px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>{cells}</tr></table>
        </td></tr>
      </table>"""


def _item_rows(order) -> str:
    rows = []
    for item in order.items.all():
        img = _email_image(item.image)
        thumb = (f'<img src="{_e(img)}" width="64" height="64" alt="" '
                 f'style="display:block;width:64px;height:64px;border-radius:12px;border:1px solid {LINE};object-fit:cover;" />'
                 if img else
                 f'<div style="width:64px;height:64px;border-radius:12px;background:{PANEL};border:1px solid {LINE};"></div>')
        size = getattr(item, 'size', None)
        details = [f'Qty {item.quantity}']
        if size:
            details.insert(0, f'Size {_e(size)}')
        if item.quantity > 1:
            details.append(f'{_money(item.price)} each')
        rows.append(f"""
          <tr>
            <td width="76" valign="top" style="padding:14px 0;border-bottom:1px solid {LINE};">{thumb}</td>
            <td valign="top" style="padding:14px 12px 14px 0;border-bottom:1px solid {LINE};">
              <p style="margin:2px 0 4px;font-family:{FONT};font-size:14px;line-height:1.4;font-weight:600;color:{INK};">{_e(item.name)}</p>
              <p style="margin:0;font-family:{FONT};font-size:13px;color:{MUTED};">{' &middot; '.join(details)}</p>
            </td>
            <td align="right" valign="top" style="padding:16px 0 14px;border-bottom:1px solid {LINE};white-space:nowrap;
                font-family:{FONT};font-size:14px;font-weight:600;color:{INK};">{_money(item.price * item.quantity)}</td>
          </tr>""")
    return f"""
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0;">
        {''.join(rows)}
      </table>"""


def _totals(order) -> str:
    def row(label, value, strong=False, color=MUTED):
        size = '16px' if strong else '14px'
        weight = '700' if strong else '500'
        label_color = INK if strong else MUTED
        pad = '14px 0 0' if strong else '6px 0 0'
        return f"""
          <tr>
            <td style="padding:{pad};font-family:{FONT};font-size:{size};font-weight:{weight};color:{label_color};">{label}</td>
            <td align="right" style="padding:{pad};font-family:{FONT};font-size:{size};font-weight:{weight};color:{color};">{value}</td>
          </tr>"""

    lines = []
    subtotal = getattr(order, 'subtotal', None)
    if subtotal:
        lines.append(row('Subtotal', _money(subtotal)))
    discount = getattr(order, 'discount', None)
    if discount:
        code = f' ({_e(order.coupon_code)})' if getattr(order, 'coupon_code', None) else ''
        lines.append(row(f'Discount{code}', f'&minus;{_money(discount)}', color='#15803d'))
    if subtotal:
        shipping = getattr(order, 'shipping_cost', 0) or 0
        lines.append(row('Delivery', _money(shipping) if shipping else 'Free'))
        tax = getattr(order, 'tax', None)
        if tax:
            lines.append(row('Tax', _money(tax)))
    lines.append(row('Total', _money(order.total), strong=True, color=BRAND))
    return f"""
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 0;">
        {''.join(lines)}
      </table>"""


def _address_block(order) -> str:
    snap = getattr(order, 'shipping_address_snapshot', None) or {}
    if not isinstance(snap, dict) or not snap:
        return ''

    def get(*keys):
        for key in keys:
            if snap.get(key):
                return str(snap[key])
        return ''

    city_line = ', '.join(p for p in [get('city'), get('state')] if p)
    if get('postal_code', 'postalCode'):
        city_line = f"{city_line} {get('postal_code', 'postalCode')}".strip()
    lines = [get('line1'), get('line2'), get('locality'), city_line]
    address = '<br />'.join(_e(line) for line in lines if line)
    phone = get('contact_no', 'contactNo')
    return f"""
      <p style="margin:0 0 8px;font-family:{FONT};font-size:11px;font-weight:600;letter-spacing:1.5px;
                text-transform:uppercase;color:{FAINT};">Delivering to</p>
      <p style="margin:0;font-family:{FONT};font-size:14px;line-height:1.65;color:{MUTED};">
        <strong style="color:{INK};">{_e(get('name'))}</strong><br />{address}{'<br />' + _e(phone) if phone else ''}
      </p>"""


def _order_date(order) -> str:
    created = getattr(order, 'created_at', None) or timezone.now()
    try:
        created = timezone.localtime(created)
    except Exception:
        pass
    return f"{created.day} {created.strftime('%b %Y')}"


def _payment_label(order) -> str:
    method = (getattr(order, 'payment_method', '') or '').lower()
    if method == 'cod':
        return 'Cash on delivery'
    if (getattr(order, 'payment_status', '') or '').lower() == 'paid':
        return 'Paid online'
    return 'Online'


# ─────────────────────────────────────────────
# 1. Email Verification OTP
# ─────────────────────────────────────────────

def send_verification_otp(user_name: str, to_email: str, otp: str):
    subject = "Your Crystal Readymade verification code"
    text = (
        f"Hi {_first_name(user_name)},\n\n"
        f"Your verification code is: {otp}\n\n"
        f"Enter it on the sign-up page to finish creating your account. "
        f"It expires in 10 minutes. Never share this code with anyone.\n\n"
        f"If you didn't try to create an account, you can ignore this email.\n\n"
        f"— Crystal Readymade, {STORE_ADDRESS}"
    )
    html_body = _html_wrap(subject, f"""
      <div style="text-align:center;">
        {_eyebrow('Verify your email')}
        {_heading('One step', 'to go')}
        {_para(f'Hi <strong style="color:{INK};">{_e(_first_name(user_name))}</strong>, enter this code on the sign-up page to finish creating your Crystal Readymade account.', margin='0')}
        {_code_block(otp)}
        {_divider('28px 0 20px')}
        {_para("Didn't try to sign up? You can safely ignore this email &mdash; no account will be created.", margin='0', size=13, color=FAINT)}
      </div>
    """, preheader=f"Your code is {otp}. It expires in 10 minutes.")
    return _send(to_email, subject, text, html_body)


# ─────────────────────────────────────────────
# 2. Welcome Email (after email verified)
# ─────────────────────────────────────────────

def _welcome_tile(href: str, title: str, text: str) -> str:
    return f"""
      <td class="stack stack-gap" width="33%" valign="top" style="padding:0 6px;">
        <a href="{href}" target="_blank" style="display:block;text-decoration:none;background:{PANEL};
           border:1px solid {LINE};border-radius:14px;padding:16px 14px;">
          <p style="margin:0 0 4px;font-family:{FONT};font-size:14px;font-weight:700;color:{INK};">{title}</p>
          <p style="margin:0 0 8px;font-family:{FONT};font-size:12px;line-height:1.5;color:{MUTED};">{text}</p>
          <p style="margin:0;font-family:{FONT};font-size:12px;font-weight:600;color:{BRAND};">Explore &rarr;</p>
        </a>
      </td>"""


def send_welcome_email(user_name: str, to_email: str):
    site = _site()
    first = _first_name(user_name)
    subject = f"Welcome to Crystal Readymade, {first}"
    text = (
        f"Hi {first},\n\n"
        f"Welcome to Crystal Readymade! Your account is ready.\n\n"
        f"School uniforms: {site}/school-uniforms\n"
        f"Clothing: {site}/products\n"
        f"Your orders: {site}/orders\n\n"
        f"— Crystal Readymade, {STORE_ADDRESS}"
    )
    html_body = _html_wrap(subject, f"""
      <div style="text-align:center;">
        {_eyebrow('Welcome')}
        {_heading(f'Hello, {_e(first)}.', 'You’re in!')}
        {_para('Your account is ready. Find your school’s uniform, shop everyday clothing for the family, and track every order in one place.', margin='0 0 24px')}
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;">
        <tr>
          {_welcome_tile(f'{site}/school-uniforms', 'School uniforms', 'Pick your school and see its full kit.')}
          {_welcome_tile(f'{site}/products', 'Clothing', 'Everyday wear for kids and adults.')}
          {_welcome_tile(f'{site}/orders', 'Your orders', 'Track deliveries and past orders.')}
        </tr>
      </table>
      <div style="text-align:center;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td>
          {_button(site, 'Start shopping')}
        </td></tr></table>
      </div>
    """, preheader="Your account is ready. Find your school's uniform and more.")
    return _send(to_email, subject, text, html_body)


# ─────────────────────────────────────────────
# 3. Order Placed Confirmation
# ─────────────────────────────────────────────

def send_order_placed(user_name: str, to_email: str, order):
    site = _site()
    first = _first_name(user_name)
    total = _money(order.total)
    subject = f"Order #{order.id} confirmed — Crystal Readymade"
    item_lines = "\n".join(
        f"  - {item.name}"
        + (f" (Size {getattr(item, 'size', None)})" if getattr(item, 'size', None) else '')
        + f" x{item.quantity}: {_money(item.price * item.quantity)}"
        for item in order.items.all()
    )
    text = (
        f"Hi {first},\n\n"
        f"Thank you! Your order #{order.id} is confirmed.\n\n"
        f"{item_lines}\n\nTotal: {total}\n\n"
        f"We'll email you again when it ships. Delivery usually takes 7-10 business days.\n"
        f"View your order: {site}/orders\n\n"
        f"— Crystal Readymade, {STORE_ADDRESS}"
    )
    html_body = _html_wrap(subject, f"""
      {_eyebrow('Order confirmed')}
      {_heading(f'Thank you, {_e(first)}. Your order is', 'confirmed')}
      {_para('We’ve received your order and our team is getting it ready. We’ll email you again as soon as it ships.', margin='0')}
      {_meta_row([('Order', f'#{order.id}'), ('Placed on', _order_date(order)), ('Payment', _payment_label(order))])}
      {_tracker(0)}
      {_divider('24px 0 4px')}
      {_item_rows(order)}
      {_totals(order)}
      {_divider('28px 0 24px')}
      {_address_block(order)}
      <div style="margin-top:28px;">{_button(f'{site}/orders', 'View your order')}</div>
      {_para('Delivery usually takes 7&ndash;10 business days. Returns are accepted within 7 days of delivery.', margin='24px 0 0', size=13, color=FAINT)}
    """, preheader=f"Order #{order.id} · {total} · we'll let you know when it ships.")
    return _send(to_email, subject, text, html_body)


# ─────────────────────────────────────────────
# 4. Order Status Update
# ─────────────────────────────────────────────

STATUS_CONFIG = {
    'processing': {
        'label': 'Processing',
        'eyebrow': 'Order update',
        'heading': ('Your order is', 'being packed'),
        'message': "Our team is preparing your items. We'll email you as soon as it ships.",
    },
    'shipped': {
        'label': 'Shipped',
        'eyebrow': 'On its way',
        'heading': ('Your order has', 'shipped'),
        'message': "Your parcel has left our store and is on its way to you.",
    },
    'delivered': {
        'label': 'Delivered',
        'eyebrow': 'Delivered',
        'heading': ('Your order has', 'arrived'),
        'message': "We hope everything fits perfectly. If anything isn't right, you can return it within 7 days.",
    },
    'cancelled': {
        'label': 'Cancelled',
        'eyebrow': 'Order cancelled',
        'heading': ('Your order was', 'cancelled'),
        'message': "If you paid online, the refund goes back to your original payment method within 5–7 business days. "
                   "If this wasn't expected, please contact us.",
    },
}


def send_order_status_update(user_name: str, to_email: str, order):
    site = _site()
    first = _first_name(user_name)
    status_key = (order.status or '').lower()
    cfg = STATUS_CONFIG.get(status_key, {
        'label': (order.status or 'Updated').replace('_', ' ').capitalize(),
        'eyebrow': 'Order update',
        'heading': ('Your order is', (order.status or 'updated').replace('_', ' ')),
        'message': f"Your order status is now {(order.status or 'updated').replace('_', ' ')}.",
    })
    cancelled = status_key == 'cancelled'

    if cancelled:
        progress = f"""
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;">
        <tr><td bgcolor="#fef2f2" style="background:#fef2f2;border:1px solid #fecaca;border-radius:14px;padding:14px 18px;
                font-family:{FONT};font-size:14px;line-height:1.6;color:#991b1b;">
          <strong>Order #{order.id} cancelled.</strong> Nothing more will be charged for this order.
        </td></tr>
      </table>"""
    else:
        progress = _tracker(STATUS_STEP.get(status_key, 0))

    tracking_html = ''
    if order.tracking_number:
        tracking_html = _meta_row([('Tracking number', _e(order.tracking_number))])

    subject = f"Order #{order.id}: {cfg['label']} — Crystal Readymade"
    text = (
        f"Hi {first},\n\n"
        f"Your order #{order.id} is now {cfg['label'].lower()}.\n"
        f"{cfg['message']}\n"
        + (f"Tracking number: {order.tracking_number}\n" if order.tracking_number else '')
        + f"\nView your order: {site}/orders\n\n"
        f"— Crystal Readymade, {STORE_ADDRESS}"
    )
    plain, accent = cfg['heading']
    html_body = _html_wrap(subject, f"""
      {_eyebrow(f"{cfg['eyebrow']} &middot; #{order.id}")}
      {_heading(plain, _e(accent))}
      {_para(f'Hi <strong style="color:{INK};">{_e(first)}</strong>. {cfg["message"]}', margin='0')}
      {progress}
      {tracking_html}
      {_divider('24px 0 4px')}
      {_item_rows(order)}
      {_totals(order)}
      <div style="margin-top:28px;">{_button(f'{site}/orders', 'View order details')}</div>
    """, preheader=f"Order #{order.id} is {cfg['label'].lower()}.")
    return _send(to_email, subject, text, html_body)


# ─────────────────────────────────────────────
# 5. Password Reset OTP
# ─────────────────────────────────────────────

def send_password_reset_otp(user_name: str, to_email: str, otp: str):
    subject = "Your Crystal Readymade password reset code"
    text = (
        f"Hi {_first_name(user_name)},\n\n"
        f"Your password reset code is: {otp}\n\n"
        f"It expires in 10 minutes. Never share this code with anyone.\n"
        f"If you didn't ask to reset your password, ignore this email; your password stays the same.\n\n"
        f"— Crystal Readymade, {STORE_ADDRESS}"
    )
    html_body = _html_wrap(subject, f"""
      <div style="text-align:center;">
        {_eyebrow('Password reset')}
        {_heading('Reset your', 'password')}
        {_para(f'Hi <strong style="color:{INK};">{_e(_first_name(user_name))}</strong>, use this code to choose a new password for your account.', margin='0')}
        {_code_block(otp)}
        {_divider('28px 0 20px')}
        {_para("Didn't ask for this? You can ignore this email &mdash; your password stays the same.", margin='0', size=13, color=FAINT)}
      </div>
    """, preheader=f"Your reset code is {otp}. It expires in 10 minutes.")
    return _send(to_email, subject, text, html_body)
