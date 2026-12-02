import Gio from "gi://Gio";
import GLib from "gi://GLib";

const nine = (prefix: string) => Array.from({ length: 9 }, (_, i) => `${prefix}${i + 1}`);
const TARGETS = [
  {
    schema: "org.gnome.shell.keybindings",
    keys: nine("switch-to-application-"),
  },
  {
    schema: "org.gnome.desktop.wm.keybindings",
    keys: nine("move-to-workspace-"),
  }
]

interface Saved {
  settings: Gio.Settings;
  key: string;
  value: GLib.Variant | null;
}

export default class ShortcutOverride {
  private _saved: Saved[] = [];

  apply() {
    if (this._saved.length > 0) {
      return;
    }

    for (const { schema, keys } of TARGETS) {
      const settings = new Gio.Settings({ schemaId: schema });
      for (const key of keys) {
        this._saved.push({
          settings,
          key,
          value: settings.get_user_value(key)
        })
        settings.set_strv(key, []);
      }
    }
  }

  restore() {
    for (const { settings, key, value } of this._saved) {
      if (value === null) {
        settings.reset(key);
      } else {
        settings.set_value(key, value);
      }
    }
    this._saved = [];
    Gio.Settings.sync();
  }
}
