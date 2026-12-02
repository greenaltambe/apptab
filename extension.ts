import Gio from "gi://Gio";
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";
import St from "gi://St";
import Panel from "./ui/Panel.js";
import WorkspaceBar from "./ui/WorkspaceBar.js";

// The main extension class
export default class AppTab extends Extension {
  gsettings: Gio.Settings | null = null;
  private _panel: St.BoxLayout | null = null;
  private _workspaceBar: WorkspaceBar | null = null;

  enable(): void {
    this.gsettings = this.getSettings();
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
  }
}
