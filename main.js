const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs-extra');
const os = require('os');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 850,
    minWidth: 900,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets', 'icon.png'),
    titleBarStyle: 'default',
    show: false,
    frame: true
  });

  mainWindow.loadFile('index.html');
  
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Get system folders dynamically
function getSystemFolders() {
  const homeDir = os.homedir();
  const platform = os.platform();
  
  let folders = {
    desktop: path.join(homeDir, 'Desktop'),
    downloads: path.join(homeDir, 'Downloads'),
    documents: path.join(homeDir, 'Documents'),
    pictures: path.join(homeDir, 'Pictures'),
    music: path.join(homeDir, 'Music'),
    videos: path.join(homeDir, 'Videos')
  };

  // Windows specific paths
  if (platform === 'win32') {
    folders = {
      desktop: path.join(homeDir, 'Desktop'),
      downloads: path.join(homeDir, 'Downloads'),
      documents: path.join(homeDir, 'Documents'),
      pictures: path.join(homeDir, 'Pictures'),
      music: path.join(homeDir, 'Music'),
      videos: path.join(homeDir, 'Videos')
    };
  }
  // macOS specific paths
  else if (platform === 'darwin') {
    folders = {
      desktop: path.join(homeDir, 'Desktop'),
      downloads: path.join(homeDir, 'Downloads'),
      documents: path.join(homeDir, 'Documents'),
      pictures: path.join(homeDir, 'Pictures'),
      music: path.join(homeDir, 'Music'),
      videos: path.join(homeDir, 'Movies')
    };
  }
  // Linux specific paths
  else if (platform === 'linux') {
    folders = {
      desktop: path.join(homeDir, 'Desktop'),
      downloads: path.join(homeDir, 'Downloads'),
      documents: path.join(homeDir, 'Documents'),
      pictures: path.join(homeDir, 'Pictures'),
      music: path.join(homeDir, 'Music'),
      videos: path.join(homeDir, 'Videos')
    };
  }

  // Verify folders exist and return only those that do
  const validFolders = {};
  for (const [key, folderPath] of Object.entries(folders)) {
    try {
      if (fs.existsSync(folderPath)) {
        validFolders[key] = folderPath;
      }
    } catch (error) {
      console.warn(`Folder ${folderPath} doesn't exist or is inaccessible`);
    }
  }

  return validFolders;
}

// IPC Handlers
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Folder to Organize'
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('get-system-folders', async () => {
  return getSystemFolders();
});

ipcMain.handle('scan-folder', async (event, folderPath) => {
  try {
    const FILE_CATEGORIES = {
      "Images": [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".svg", ".webp", ".heic", ".tiff", ".tif", ".ico", ".raw", ".cr2", ".nef", ".arw"],
      "Documents": [".pdf", ".docx", ".doc", ".txt", ".rtf", ".xlsx", ".xls", ".pptx", ".ppt", ".md", ".csv", ".tsv", ".odt", ".ods", ".odp"],
      "Archives": [".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz", ".iso", ".dmg", ".pkg"],
      "Audio": [".mp3", ".wav", ".aac", ".flac", ".m4a", ".ogg", ".wma", ".aiff", ".ape", ".opus"],
      "Video": [".mp4", ".avi", ".mov", ".mkv", ".wmv", ".flv", ".webm", ".m4v", ".mpeg", ".mpg", ".3gp", ".ts", ".mts"],
      "Scripts": [".py", ".js", ".html", ".htm", ".css", ".php", ".java", ".cpp", ".c", ".h", ".json", ".xml", ".yml", ".yaml", ".sql", ".sh", ".bat", ".ps1"],
      "Executables": [".exe", ".msi", ".dmg", ".pkg", ".deb", ".rpm", ".appimage", ".bat", ".sh", ".com", ".app", ".apk"],
      "Design_Files": [".psd", ".ai", ".sketch", ".fig", ".xd", ".indd", ".afphoto", ".afdesign", ".cdr", ".eps"],
      "Databases": [".db", ".sqlite", ".mdb", ".accdb", ".sql", ".dbf"],
      "Ebooks": [".epub", ".mobi", ".azw", ".azw3"],
      "Fonts": [".ttf", ".otf", ".woff", ".woff2", ".eot"],
      "Torrents": [".torrent"],
      "Configs": [".ini", ".cfg", ".conf", ".config", ".properties"]
    };
    const OTHER = "Other_Files";

    const items = await fs.readdir(folderPath);
    const scanResults = {
      totalFiles: 0,
      totalFolders: 0,
      totalSize: 0,
      fileTypes: new Set(),
      filesByCategory: {},
      largestFile: { name: '', size: 0, path: '' },
      oldestFile: { name: '', mtime: Date.now(), path: '' },
      newestFile: { name: '', mtime: 0, path: '' },
      categoryBreakdown: [],
      fileTypeBreakdown: {},
      scanDuration: 0
    };

    const scanStartTime = Date.now();

    // Initialize categories
    Object.keys(FILE_CATEGORIES).forEach(category => {
      scanResults.filesByCategory[category] = { 
        count: 0, 
        size: 0,
        extensions: new Set()
      };
    });
    scanResults.filesByCategory[OTHER] = { 
      count: 0, 
      size: 0,
      extensions: new Set()
    };

    let filesProcessed = 0;
    const totalItems = items.length;

    for (const itemName of items) {
      const itemPath = path.join(folderPath, itemName);
      
      try {
        const stat = await fs.stat(itemPath);

        if (stat.isDirectory()) {
          scanResults.totalFolders++;
          
          // Get folder size recursively
          try {
            const folderSize = await getFolderSize(itemPath);
            scanResults.totalSize += folderSize;
          } catch (error) {
            // If we can't get folder size, just count it and move on
            scanResults.totalSize += 0;
          }
          continue;
        }

        // Process file
        scanResults.totalFiles++;
        scanResults.totalSize += stat.size;

        const fileExtension = path.extname(itemName).toLowerCase();
        const baseName = path.basename(itemName, fileExtension);
        
        scanResults.fileTypes.add(fileExtension || 'No Extension');

        // Update file type breakdown
        if (!scanResults.fileTypeBreakdown[fileExtension]) {
          scanResults.fileTypeBreakdown[fileExtension] = { count: 0, size: 0 };
        }
        scanResults.fileTypeBreakdown[fileExtension].count++;
        scanResults.fileTypeBreakdown[fileExtension].size += stat.size;

        let categoryFound = null;
        for (const [category, extensions] of Object.entries(FILE_CATEGORIES)) {
          if (extensions.includes(fileExtension)) {
            categoryFound = category;
            break;
          }
        }

        if (categoryFound === null) {
          categoryFound = OTHER;
        }

        // Update category stats
        scanResults.filesByCategory[categoryFound].count++;
        scanResults.filesByCategory[categoryFound].size += stat.size;
        scanResults.filesByCategory[categoryFound].extensions.add(fileExtension);

        // Track largest file
        if (stat.size > scanResults.largestFile.size) {
          scanResults.largestFile = {
            name: itemName,
            size: stat.size,
            path: itemPath
          };
        }

        // Track oldest and newest files by modification time
        const mtime = stat.mtimeMs;
        if (mtime < scanResults.oldestFile.mtime) {
          scanResults.oldestFile = {
            name: itemName,
            mtime: mtime,
            path: itemPath
          };
        }
        if (mtime > scanResults.newestFile.mtime) {
          scanResults.newestFile = {
            name: itemName,
            mtime: mtime,
            path: itemPath
          };
        }

        filesProcessed++;
        
        // Send progress updates (optional - for large folders)
        if (filesProcessed % 10 === 0) {
          const progress = (filesProcessed / totalItems) * 100;
          mainWindow.webContents.send('scan-progress', {
            progress: Math.round(progress),
            currentFile: itemName,
            filesProcessed: filesProcessed,
            totalItems: totalItems
          });
        }

      } catch (error) {
        console.error(`Error scanning ${itemName}:`, error);
      }
    }

    // Calculate scan duration
    scanResults.scanDuration = Date.now() - scanStartTime;

    // Convert sizes to readable format
    scanResults.totalSizeMB = (scanResults.totalSize / (1024 * 1024)).toFixed(2);
    scanResults.totalSizeGB = (scanResults.totalSize / (1024 * 1024 * 1024)).toFixed(2);
    scanResults.largestFile.sizeMB = (scanResults.largestFile.size / (1024 * 1024)).toFixed(2);
    
    // Format dates
    scanResults.oldestFile.date = new Date(scanResults.oldestFile.mtime).toLocaleDateString();
    scanResults.newestFile.date = new Date(scanResults.newestFile.mtime).toLocaleDateString();

    // Create category breakdown for UI
    scanResults.categoryBreakdown = Object.entries(scanResults.filesByCategory)
      .filter(([category, data]) => data.count > 0)
      .map(([category, data]) => ({
        category,
        count: data.count,
        size: data.size,
        sizeMB: (data.size / (1024 * 1024)).toFixed(2),
        extensions: Array.from(data.extensions).slice(0, 5) // Show top 5 extensions
      }))
      .sort((a, b) => b.count - a.count);

    // Create file type breakdown for UI (top 10)
    scanResults.topFileTypes = Object.entries(scanResults.fileTypeBreakdown)
      .map(([ext, data]) => ({
        extension: ext || 'No Extension',
        count: data.count,
        size: data.size,
        sizeMB: (data.size / (1024 * 1024)).toFixed(2)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    scanResults.fileTypesCount = scanResults.fileTypes.size;

    return {
      success: true,
      data: scanResults
    };

  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

// Helper function to get folder size recursively
async function getFolderSize(folderPath) {
  let totalSize = 0;
  
  async function scanDirectory(dir) {
    const items = await fs.readdir(dir);
    
    for (const item of items) {
      const itemPath = path.join(dir, item);
      const stat = await fs.stat(itemPath);
      
      if (stat.isDirectory()) {
        await scanDirectory(itemPath);
      } else {
        totalSize += stat.size;
      }
    }
  }
  
  await scanDirectory(folderPath);
  return totalSize;
}

ipcMain.handle('organize-files', async (event, folderPath) => {
  try {
    const FILE_CATEGORIES = {
      "Images": [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".svg", ".webp", ".heic", ".tiff"],
      "Documents": [".pdf", ".docx", ".doc", ".txt", ".rtf", ".xlsx", ".pptx", ".ppt", ".md", ".csv"],
      "Archives": [".zip", ".rar", ".7z", ".tar", ".gz", ".bz2"],
      "Audio": [".mp3", ".wav", ".aac", ".flac", ".m4a", ".ogg"],
      "Video": [".mp4", ".avi", ".mov", ".mkv", ".wmv", ".flv", ".webm", ".m4v"],
      "Scripts": [".py", ".js", ".html", ".css", ".php", ".java", ".cpp", ".c", ".json", ".xml"],
      "Executables": [".exe", ".msi", ".dmg", ".pkg", ".deb", ".appimage", ".bat", ".sh"],
      "Design_Files": [".psd", ".ai", ".sketch", ".fig", ".xd", ".indd"],
      "Torrents": [".torrent"],
    };
    const OTHER = "Other_Files";

    const items = await fs.readdir(folderPath);
    const movedFiles = [];
    const skippedItems = [];

    for (const itemName of items) {
      const itemPath = path.join(folderPath, itemName);
      
      try {
        const stat = await fs.stat(itemPath);

        if (stat.isDirectory()) {
          if (!FILE_CATEGORIES[itemName] && itemName !== OTHER) {
            skippedItems.push(`📁 ${itemName}`);
          }
          continue;
        }

        const fileExtension = path.extname(itemName).toLowerCase();
        let categoryFound = null;

        for (const [category, extensions] of Object.entries(FILE_CATEGORIES)) {
          if (extensions.includes(fileExtension)) {
            categoryFound = category;
            break;
          }
        }

        if (categoryFound === null) {
          categoryFound = OTHER;
        }

        const categoryFolder = path.join(folderPath, categoryFound);
        await fs.ensureDir(categoryFolder);

        let newPath = path.join(categoryFolder, itemName);
        
        let counter = 1;
        const nameParts = path.parse(itemName);
        while (await fs.pathExists(newPath)) {
          const newName = `${nameParts.name}_${counter}${nameParts.ext}`;
          newPath = path.join(categoryFolder, newName);
          counter++;
        }

        await fs.move(itemPath, newPath);
        movedFiles.push({ name: itemName, category: categoryFound });

      } catch (error) {
        console.error(`Error moving ${itemName}:`, error);
      }
    }

    return {
      success: true,
      movedFiles,
      skippedItems,
      totalMoved: movedFiles.length,
      totalSkipped: skippedItems.length
    };

  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

ipcMain.handle('show-dialog', async (event, options) => {
  const result = await dialog.showMessageBox(mainWindow, options);
  return result;
});

ipcMain.handle('open-external', async (event, url) => {
  await shell.openExternal(url);
});

// Listen for scan progress
ipcMain.on('scan-progress', (event, progress) => {
  mainWindow.webContents.send('scan-progress-update', progress);
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});