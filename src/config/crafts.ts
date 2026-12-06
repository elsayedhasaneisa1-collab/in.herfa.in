// Compatibility export for earlier consumers. Add or edit crafts in crafts.json only.
import catalogue from "./crafts.json";
export type CraftIcon = string;
export type CraftDefinition = {
  name: string;
  slug: string;
  icon: CraftIcon;
  photo: string;
  description?: string;
  active?: boolean;
};
export const CRAFT_DEFINITIONS: CraftDefinition[] = catalogue.map((c) => ({
  name: c.key,
  slug: c.slug,
  icon: c.icon,
  photo: c.photo,
  description: c.description,
  active: c.active,
}));
