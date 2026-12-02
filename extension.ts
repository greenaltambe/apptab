import Gio from "gi://Gio";
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";
import type St from "gi://St";
import Panel from "./ui/Panel.js";
import WorkspaceBar from "./ui/WorkspaceBar.js";
import ShortcutOverride from "./utils/ShortcutOverride.js";

// The main extension class
export default class AppTab extends Extension {
  gsettings: Gio.Settings | null = null;
  private _panel: St.BoxLayout | null = null;
  private _workspaceBar: WorkspaceBar | null = null;
  private _shortcutOverride: ShortcutOverride | null = null;

  enable(): void {
    this.gsettings = this.getSettings();
    // Free the default shortcuts first, so our own keybindings can grab them
    this._shortcutOverride = new ShortcutOverride();
    this._shortcutOverride.apply();
    this._panel = new Panel(this.gsettings); // Passing instance of gnome settings to the Panel
    this._workspaceBar = new WorkspaceBar(this.gsettings, this.uuid); // Passing instance of gnome settings to the WorkspaceBar
  }

  disable(): void {
    if (this._panel) {
      this._panel.destroy();
    }
    if (this._workspaceBar) {
      this._workspaceBar.destroy();
    }
    this._panel = null; // remove and set instance of the panel to null
    this.gsettings = null; // remove and set the instance of settings to null
    this._workspaceBar = null; // remove and set instance of the workspace bar to null
    this._shortcutOverride?.restore(); // Restore the original shortcuts
    this._shortcutOverride = null; // remove and set the instance of the shortcut override to null
  }
}
