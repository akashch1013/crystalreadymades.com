/** The catalogue's "School Uniforms" parent category, which also has a dedicated /school-uniforms page. */
export const isSchoolUniformCategory = (c: { name?: string; slug?: string }) =>
  /uniform/i.test(`${c.slug ?? ''} ${c.name ?? ''}`);
