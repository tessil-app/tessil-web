import { error, redirect } from "@sveltejs/kit";
import { FORMS_ANNOUNCED } from "$lib/config/launch";

// Portals are no longer offered (ADR-0018). Old links land on forms.
export const prerender = FORMS_ANNOUNCED;

export const load = () => {
  if (!FORMS_ANNOUNCED) error(404, "Not found");
  redirect(308, "/forms");
};
