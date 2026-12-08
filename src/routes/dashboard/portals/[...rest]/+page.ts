import { redirect } from "@sveltejs/kit";

// Portals are no longer offered (ADR-0018). Old addresses land on forms.
export const prerender = false;

export const load = () => {
  redirect(307, "/dashboard/forms");
};
