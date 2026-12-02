import Gio from "gi://Gio";
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";
import St from "gi://St";
import Panel from "./ui/Panel.js";

// The main extension class
export default class AppTab extends Extension {
  gsettings: Gio.Settings | null = null;
  private _panel: St.BoxLayout | null = null;

  enable(): void {
    this.gsettings = this.getSettings();
    this._panel = new Panel(this.gsettings); // Passing instance of gnome settings to the Panel
  }

  disable(): void {
    if (this._panel) {
      this._panel.destroy();
    }
    this._panel = null; // remove and set instance of the panel to null
    this.gsettings = null; // remove and set the instance of settings to null
  }
}
