import Ember from "../themes/Ember.json";
import Glacier from "../themes/Glacier.json";
import Matcha from "../themes/Matcha.json";

export const presets = [Glacier, Matcha, Ember];
/** The starting palette a project is based on. */
export const presetOf = (name: string) => presets.find((p) => p.name === name)!;
