const { app, BrowserWindow, ipcMain } = require("electron");
const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");

const isDev = !app.isPackaged;

app.setName("Notebook Todo");
app.setPath("userData", path.join(app.getPath("appData"), "Notebook Todo"));

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 980,
    height: 760,
    minWidth: 420,
    minHeight: 620,
    backgroundColor: "#f5f2ec",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));

  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: "detach" });
  }
}

function setWindowsWallpaper(imagePath) {
  const escapedPath = imagePath.replace(/'/g, "''");
  const script = `
$imagePath = '${escapedPath}'
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name WallpaperStyle -Value '10'
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name TileWallpaper -Value '0'
Add-Type @'
using System.Runtime.InteropServices;
public class Wallpaper {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
'@
$ok = [Wallpaper]::SystemParametersInfo(20, 0, $imagePath, 3)
if (-not $ok) { throw 'Windows wallpaper update failed.' }
`;

  return new Promise((resolve, reject) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", script],
      { windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr || error.message));
          return;
        }
        resolve(stdout);
      },
    );
  });
}

ipcMain.handle("wallpaper:set", async (_event, dataUrl) => {
  if (process.platform !== "win32") {
    throw new Error("Windows에서만 배경화면을 바로 설정할 수 있어요.");
  }

  const match = /^data:image\/png;base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error("배경화면 이미지 형식이 올바르지 않아요.");
  }

  const wallpaperPath = path.join(app.getPath("userData"), "monthly-goals-wallpaper.png");
  fs.writeFileSync(wallpaperPath, Buffer.from(match[1], "base64"));
  await setWindowsWallpaper(wallpaperPath);

  return { wallpaperPath };
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
