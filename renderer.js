class ModernFolderOrganizer {
    constructor() {
        this.selectedFolderPath = null;
        this.isOrganizing = false;
        this.currentPage = 'organize';
        this.systemFolders = {};
        this.categories = {
            "Images": { icon: 'bx bx-image', color: '#10b981', extensions: [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".svg", ".webp"] },
            "Documents": { icon: 'bx bx-file', color: '#6366f1', extensions: [".pdf", ".docx", ".doc", ".txt", ".rtf", ".xlsx", ".pptx"] },
            "Archives": { icon: 'bx bx-archive', color: '#f59e0b', extensions: [".zip", ".rar", ".7z", ".tar", ".gz", ".bz2"] },
            "Audio": { icon: 'bx bx-music', color: '#8b5cf6', extensions: [".mp3", ".wav", ".aac", ".flac", ".m4a", ".ogg"] },
            "Video": { icon: 'bx bx-video', color: '#ef4444', extensions: [".mp4", ".avi", ".mov", ".mkv", ".wmv", ".flv", ".webm"] },
            "Scripts": { icon: 'bx bx-code', color: '#06b6d4', extensions: [".py", ".js", ".html", ".css", ".php", ".java", ".cpp", ".c"] },
            "Executables": { icon: 'bx bx-cog', color: '#84cc16', extensions: [".exe", ".msi", ".dmg", ".pkg", ".deb", ".appimage"] },
            "Design_Files": { icon: 'bx bx-palette', color: '#ec4899', extensions: [".psd", ".ai", ".sketch", ".fig", ".xd", ".indd"] },
            "Torrents": { icon: 'bx bx-download', color: '#f97316', extensions: [".torrent"] },
            "Other_Files": { icon: 'bx bx-file-blank', color: '#64748b', extensions: [] }
        };

        this.initializeApp();
    }

    async initializeApp() {
        this.initializeElements();
        await this.loadSystemFolders();
        this.attachEventListeners();
        this.populateCategories();
        this.updateStats();
        this.setupFAQ();
        this.updateQuickActions();
        this.applySettings(this.getSettings()); 
    }

    async loadSystemFolders() {
        try {
            this.systemFolders = await window.electronAPI.getSystemFolders();
            console.log('Loaded system folders:', this.systemFolders);
        } catch (error) {
            console.error('Failed to load system folders:', error);
            this.systemFolders = {
                desktop: 'Desktop',
                downloads: 'Downloads',
                documents: 'Documents',
                pictures: 'Pictures',
                music: 'Music',
                videos: 'Videos'
            };
        }
    }

    initializeElements() {
        // Core elements
        this.browseBtn = document.getElementById('browseBtn');
        this.organizeBtn = document.getElementById('organizeBtn');
        this.folderPath = document.getElementById('folderPath');
        this.progressSection = document.getElementById('progressSection');
        this.progressFill = document.getElementById('progressFill');
        this.progressPercent = document.getElementById('progressPercent');
        this.filesProcessed = document.getElementById('filesProcessed');
        this.currentAction = document.getElementById('currentAction');
        this.btnLoading = document.getElementById('btnLoading');
        this.categoriesGrid = document.getElementById('categoriesGrid');

        // Scan elements
        this.scanBrowseBtn = document.getElementById('scanBrowseBtn');
        this.scanFolderPath = document.getElementById('scanFolderPath');
        this.scanBtn = document.getElementById('scanBtn');
        this.scanResults = document.getElementById('scanResults');
        this.totalFilesCount = document.getElementById('totalFilesCount');
        this.totalFoldersCount = document.getElementById('totalFoldersCount');
        this.totalSize = document.getElementById('totalSize');
        this.fileTypesCount = document.getElementById('fileTypesCount');
        this.categoryBreakdown = document.getElementById('categoryBreakdown');
        this.scanProgress = document.getElementById('scanProgress');
        this.scanProgressBar = document.getElementById('scanProgressBar');
        this.scanCurrentFile = document.getElementById('scanCurrentFile');

        // Enhanced scan elements
        this.largestFileElement = document.getElementById('largestFile');
        this.oldestFileElement = document.getElementById('oldestFile');
        this.newestFileElement = document.getElementById('newestFile');
        this.scanDurationElement = document.getElementById('scanDuration');
        this.fileTypeBreakdownElement = document.getElementById('fileTypeBreakdown');

        // Stats elements
        this.totalFolders = document.getElementById('totalFolders');
        this.totalFiles = document.getElementById('totalFiles');
        this.lastOrganized = document.getElementById('lastOrganized');

        // Navigation
        this.navItems = document.querySelectorAll('.nav-item');
        this.pages = document.querySelectorAll('.page');

        // Quick actions container
        this.quickActionsContainer = document.querySelector('.quick-actions');

        // Settings elements
        this.settingsBtn = document.querySelector('.btn-icon[title="Settings"]');
        this.settingsModal = document.getElementById('settingsModal');
        this.settingsClose = document.getElementById('settingsClose');
        this.settingsSave = document.getElementById('settingsSave');
        this.settingsReset = document.getElementById('settingsReset');
        
        // Settings inputs (removed theme and animation inputs)
        this.autoCreateFolders = document.getElementById('autoCreateFolders');
        this.skipExistingFolders = document.getElementById('skipExistingFolders');
        this.confirmOrganize = document.getElementById('confirmOrganize');
        this.overwriteFiles = document.getElementById('overwriteFiles');
        this.createBackup = document.getElementById('createBackup');
        this.showNotifications = document.getElementById('showNotifications');
        this.soundEffects = document.getElementById('soundEffects');
        this.debugMode = document.getElementById('debugMode');
        this.autoSaveScans = document.getElementById('autoSaveScans');
    }

    updateQuickActions() {
        if (!this.quickActionsContainer) return;

        this.quickActionsContainer.innerHTML = '';

        const quickActions = [
            { key: 'desktop', icon: 'bx bx-desktop', label: 'Desktop' },
            { key: 'downloads', icon: 'bx bx-download', label: 'Downloads' },
            { key: 'documents', icon: 'bx bx-file', label: 'Documents' },
            { key: 'pictures', icon: 'bx bx-image', label: 'Pictures' },
            { key: 'music', icon: 'bx bx-music', label: 'Music' },
            { key: 'videos', icon: 'bx bx-video', label: 'Videos' }
        ];

        quickActions.forEach(action => {
            if (this.systemFolders[action.key]) {
                const button = document.createElement('button');
                button.className = 'quick-action-btn';
                button.dataset.folder = action.key;
                button.innerHTML = `
                    <i class="${action.icon}"></i>
                    <span>${action.label}</span>
                `;
                this.quickActionsContainer.appendChild(button);
            }
        });

        this.attachQuickActionListeners();
    }

    attachQuickActionListeners() {
        document.querySelectorAll('.quick-action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const folderKey = e.currentTarget.dataset.folder;
                this.selectQuickFolder(folderKey);
            });
        });
    }

    attachEventListeners() {
        // Organize page
        this.browseBtn.addEventListener('click', () => this.selectFolder());
        this.organizeBtn.addEventListener('click', () => this.organizeFolder());

        // Scan page
        this.scanBrowseBtn.addEventListener('click', () => this.selectScanFolder());
        this.scanBtn.addEventListener('click', () => this.scanFolder());

        // Navigation
        this.navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const page = e.currentTarget.dataset.page;
                this.switchPage(page);
            });
        });

        // External links
        document.querySelectorAll('a[target="_blank"]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                window.electronAPI.openExternal(e.currentTarget.href);
            });
        });

        // Email link
        document.querySelector('a[href^="mailto:"]')?.addEventListener('click', (e) => {
            e.preventDefault();
            window.electronAPI.openExternal(e.currentTarget.href);
        });

        // Scan progress listener
        window.electronAPI.onScanProgress((event, progress) => {
            this.updateScanProgress(progress);
        });

        // Settings events
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.settingsClose.addEventListener('click', () => this.closeSettings());
        this.settingsSave.addEventListener('click', () => this.saveSettings());
        this.settingsReset.addEventListener('click', () => this.resetSettings());
        
        // Close modal when clicking outside
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.closeSettings();
            }
        });
        
        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.settingsModal.classList.contains('show')) {
                this.closeSettings();
            }
        });
    }

    // Settings Methods
    openSettings() {
        this.loadSettings();
        this.settingsModal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    closeSettings() {
        this.settingsModal.classList.remove('show');
        document.body.style.overflow = '';
    }

    loadSettings() {
        const settings = this.getSettings();
        
        // Set values from stored settings (removed theme and animations)
        this.autoCreateFolders.checked = settings.autoCreateFolders !== false;
        this.skipExistingFolders.checked = settings.skipExistingFolders !== false;
        this.confirmOrganize.checked = settings.confirmOrganize !== false;
        this.overwriteFiles.checked = settings.overwriteFiles || false;
        this.createBackup.checked = settings.createBackup || false;
        this.showNotifications.checked = settings.showNotifications !== false;
        this.soundEffects.checked = settings.soundEffects !== false;
        this.debugMode.checked = settings.debugMode || false;
        this.autoSaveScans.checked = settings.autoSaveScans || false;
    }

    saveSettings() {
        const settings = {
            // Removed theme and animations
            autoCreateFolders: this.autoCreateFolders.checked,
            skipExistingFolders: this.skipExistingFolders.checked,
            confirmOrganize: this.confirmOrganize.checked,
            overwriteFiles: this.overwriteFiles.checked,
            createBackup: this.createBackup.checked,
            showNotifications: this.showNotifications.checked,
            soundEffects: this.soundEffects.checked,
            debugMode: this.debugMode.checked,
            autoSaveScans: this.autoSaveScans.checked,
            lastUpdated: new Date().toISOString()
        };
        
        localStorage.setItem('folderOrganizerSettings', JSON.stringify(settings));
        this.applySettings(settings);
        this.closeSettings();
        this.showToast('Settings Saved', 'Your preferences have been updated.', 'success');
    }

    resetSettings() {
        const defaultSettings = {
            // Removed theme and animations
            autoCreateFolders: true,
            skipExistingFolders: true,
            confirmOrganize: true,
            overwriteFiles: false,
            createBackup: false,
            showNotifications: true,
            soundEffects: true,
            debugMode: false,
            autoSaveScans: false
        };
        
        localStorage.setItem('folderOrganizerSettings', JSON.stringify(defaultSettings));
        this.loadSettings();
        this.applySettings(defaultSettings);
        this.showToast('Settings Reset', 'All settings have been reset to defaults.', 'success');
    }

    getSettings() {
        const stored = localStorage.getItem('folderOrganizerSettings');
        if (stored) {
            return JSON.parse(stored);
        }
        
        // Return defaults if no settings stored (removed theme and animations)
        return {
            autoCreateFolders: true,
            skipExistingFolders: true,
            confirmOrganize: true,
            overwriteFiles: false,
            createBackup: false,
            showNotifications: true,
            soundEffects: true,
            debugMode: false,
            autoSaveScans: false
        };
    }

    applySettings(settings) {
        // Apply debug mode
        if (settings.debugMode) {
            console.log('Debug mode enabled');
        }
        
        // No theme or animation settings to apply anymore
    }

    switchPage(page) {
        this.navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.page === page) {
                item.classList.add('active');
            }
        });

        this.pages.forEach(p => {
            p.classList.remove('active');
            if (p.id === `${page}-page`) {
                p.classList.add('active');
            }
        });

        this.currentPage = page;
    }

    setupFAQ() {
        const faqItems = document.querySelectorAll('.faq-item');
        faqItems.forEach(item => {
            const question = item.querySelector('.faq-question');
            question.addEventListener('click', () => {
                item.classList.toggle('active');
            });
        });
    }

    populateCategories() {
        this.categoriesGrid.innerHTML = '';
        
        Object.entries(this.categories).forEach(([name, config]) => {
            const categoryCard = document.createElement('div');
            categoryCard.className = 'category-card';
            categoryCard.innerHTML = `
                <div class="category-icon" style="background: ${config.color}">
                    <i class="${config.icon}"></i>
                </div>
                <div class="category-info">
                    <div class="category-name">${name}</div>
                    <div class="category-count">${config.extensions.length} file types</div>
                </div>
            `;
            this.categoriesGrid.appendChild(categoryCard);
        });
    }

    updateStats() {
        this.totalFolders.textContent = Object.keys(this.categories).length;
        this.totalFiles.textContent = localStorage.getItem('totalFiles') || '0';
        this.lastOrganized.textContent = localStorage.getItem('lastOrganized') || '--';
    }

    async selectFolder() {
        try {
            const folderPath = await window.electronAPI.selectFolder();
            if (folderPath) {
                this.selectedFolderPath = folderPath;
                this.folderPath.value = folderPath;
                this.showToast('Folder Selected', 'Folder has been successfully selected.', 'success');
            }
        } catch (error) {
            this.showToast('Error', 'Failed to select folder.', 'error');
        }
    }

    async selectScanFolder() {
        try {
            const folderPath = await window.electronAPI.selectFolder();
            if (folderPath) {
                this.scanFolderPath.value = folderPath;
                this.showToast('Folder Selected', 'Folder ready for scanning.', 'success');
            }
        } catch (error) {
            this.showToast('Error', 'Failed to select folder.', 'error');
        }
    }

    selectQuickFolder(folderKey) {
        const folderPath = this.systemFolders[folderKey];
        
        if (typeof folderPath === 'string' && (folderPath.includes('/') || folderPath.includes('\\'))) {
            this.selectedFolderPath = folderPath;
            this.folderPath.value = folderPath;
            this.showToast('Quick Selection', `${folderKey} folder selected.`, 'success');
        } else {
            this.showToast('Error', `Could not access ${folderKey} folder. Please use the Browse button.`, 'error');
        }
    }

    updateScanProgress(progress) {
        if (this.scanProgress && this.scanProgressBar) {
            this.scanProgress.style.display = 'block';
            this.scanProgressBar.style.width = `${progress.progress}%`;
            if (this.scanCurrentFile) {
                this.scanCurrentFile.textContent = `Scanning: ${progress.currentFile}`;
            }
        }
    }

    async organizeFolder() {
        if (this.isOrganizing) return;

        if (!this.selectedFolderPath) {
            this.showToast('Error', 'Please select a folder first!', 'error');
            return;
        }

        // Check settings for confirmation
        const settings = this.getSettings();
        if (settings.confirmOrganize) {
            const result = await window.electronAPI.showDialog({
                type: 'question',
                buttons: ['Cancel', 'Organize'],
                defaultId: 1,
                title: 'Confirm Organization',
                message: 'Ready to organize files',
                detail: `Folder: ${this.selectedFolderPath}\n\nThis will create category folders and move files automatically. Continue?`
            });

            if (result.response === 0) return;
        }

        this.startOrganization();
    }

    async scanFolder() {
        const folderPath = this.scanFolderPath.value;
        
        if (!folderPath) {
            this.showToast('Error', 'Please select a folder to scan!', 'error');
            return;
        }

        this.scanBtn.disabled = true;
        this.scanBtn.innerHTML = '<i class="bx bx-loader-circle bx-spin"></i><span>Scanning...</span>';
        
        if (this.scanProgress) {
            this.scanProgress.style.display = 'block';
            this.scanProgressBar.style.width = '0%';
        }

        try {
            const result = await window.electronAPI.scanFolder(folderPath);
            
            if (this.scanProgress) {
                this.scanProgress.style.display = 'none';
            }

            if (result.success) {
                this.displayScanResults(result.data);
                
                // Auto-save scan results if enabled
                const settings = this.getSettings();
                if (settings.autoSaveScans) {
                    this.saveScanResults(result.data);
                }
                
                this.showToast('Scan Complete', `Scanned ${result.data.totalFiles} files in ${result.data.scanDuration}ms`, 'success');
            } else {
                this.showToast('Scan Failed', result.error, 'error');
            }
        } catch (error) {
            this.showToast('Error', 'An error occurred during scanning.', 'error');
        } finally {
            this.scanBtn.disabled = false;
            this.scanBtn.innerHTML = '<i class="bx bx-search-alt"></i><span>Start Scanning</span>';
        }
    }

    saveScanResults(data) {
        const scanData = {
            ...data,
            scannedAt: new Date().toISOString(),
            folderPath: this.scanFolderPath.value
        };
        
        // Save to localStorage for demo purposes
        const scans = JSON.parse(localStorage.getItem('scanHistory') || '[]');
        scans.unshift(scanData);
        localStorage.setItem('scanHistory', JSON.stringify(scans.slice(0, 10))); // Keep last 10 scans
    }

    displayScanResults(data) {
        this.scanResults.classList.add('visible');

        // Update summary
        this.totalFilesCount.textContent = data.totalFiles.toLocaleString();
        this.totalFoldersCount.textContent = data.totalFolders.toLocaleString();
        
        if (parseFloat(data.totalSizeGB) > 1) {
            this.totalSize.textContent = `${data.totalSizeGB} GB`;
        } else {
            this.totalSize.textContent = `${data.totalSizeMB} MB`;
        }
        
        this.fileTypesCount.textContent = data.fileTypesCount.toLocaleString();

        // Update enhanced details
        if (this.largestFileElement) {
            this.largestFileElement.textContent = `${data.largestFile.name} (${data.largestFile.sizeMB} MB)`;
        }
        if (this.oldestFileElement) {
            this.oldestFileElement.textContent = `${data.oldestFile.name} (${data.oldestFile.date})`;
        }
        if (this.newestFileElement) {
            this.newestFileElement.textContent = `${data.newestFile.name} (${data.newestFile.date})`;
        }
        if (this.scanDurationElement) {
            this.scanDurationElement.textContent = `${data.scanDuration}ms`;
        }

        // Update category breakdown
        this.categoryBreakdown.innerHTML = '';
        
        data.categoryBreakdown.forEach(category => {
            const categoryItem = document.createElement('div');
            categoryItem.className = 'category-item';
            categoryItem.innerHTML = `
                <div class="category-info">
                    <div class="category-name">${category.category}</div>
                    <div class="category-extensions">
                        ${category.extensions.map(ext => `<span class="file-tag">${ext}</span>`).join('')}
                    </div>
                </div>
                <div class="category-stats">
                    <span>${category.count} files</span>
                    <span>${category.sizeMB} MB</span>
                </div>
            `;
            this.categoryBreakdown.appendChild(categoryItem);
        });

        // Update file type breakdown
        if (this.fileTypeBreakdownElement) {
            this.fileTypeBreakdownElement.innerHTML = '';
            
            data.topFileTypes.forEach(fileType => {
                const fileTypeItem = document.createElement('div');
                fileTypeItem.className = 'file-type-item';
                fileTypeItem.innerHTML = `
                    <div class="file-type-name">${fileType.extension}</div>
                    <div class="file-type-stats">
                        <span>${fileType.count} files</span>
                        <span>${fileType.sizeMB} MB</span>
                    </div>
                `;
                this.fileTypeBreakdownElement.appendChild(fileTypeItem);
            });
        }
    }

    async startOrganization() {
        this.isOrganizing = true;
        this.setUIState(false);
        this.showProgress(true);
        
        try {
            this.simulateProgress();
            
            const result = await window.electronAPI.organizeFiles(this.selectedFolderPath);
            
            this.isOrganizing = false;
            this.setUIState(true);
            this.showProgress(false);

            if (result.success) {
                this.showResults(result);
                this.updateStatsAfterOrganization(result);
            } else {
                this.showToast('Organization Failed', result.error, 'error');
            }
        } catch (error) {
            this.isOrganizing = false;
            this.setUIState(true);
            this.showProgress(false);
            this.showToast('Error', 'An error occurred during organization.', 'error');
        }
    }

    simulateProgress() {
        let progress = 0;
        const interval = setInterval(() => {
            if (!this.isOrganizing) {
                clearInterval(interval);
                return;
            }
            
            progress += Math.random() * 10;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);
            }
            
            this.updateProgress(progress, `Processing files... ${Math.floor(progress)}%`);
        }, 200);
    }

    updateProgress(percent, action = '') {
        this.progressFill.style.width = `${percent}%`;
        this.progressPercent.textContent = `${Math.floor(percent)}%`;
        this.filesProcessed.textContent = `${Math.floor(percent / 100 * 50)} files processed`;
        if (action) {
            this.currentAction.textContent = action;
        }
    }

    showProgress(show) {
        if (show) {
            this.progressSection.classList.add('visible');
            this.updateProgress(0, 'Starting organization...');
        } else {
            this.progressSection.classList.remove('visible');
        }
    }

    setUIState(enabled) {
        this.browseBtn.disabled = !enabled;
        this.organizeBtn.disabled = !enabled;
        
        if (enabled) {
            this.organizeBtn.classList.remove('loading');
            this.organizeBtn.innerHTML = `
                <i class='bx bx-folder-plus'></i>
                <span>Start Organizing</span>
                <div class="btn-loading" id="btnLoading">
                    <div class="loading-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                </div>
            `;
        } else {
            this.organizeBtn.classList.add('loading');
        }
    }

    showResults(result) {
        if (result.totalMoved === 0) {
            this.showToast('Complete', 'No files needed organizing! Everything is already in order.', 'success');
            return;
        }

        let message = `Successfully organized ${result.totalMoved} files into ${Object.keys(this.categories).length} categories.`;
        if (result.totalSkipped > 0) {
            message += ` Skipped ${result.totalSkipped} existing folders.`;
        }

        this.showToast('Organization Complete', message, 'success');
    }

    updateStatsAfterOrganization(result) {
        const now = new Date().toLocaleTimeString();
        const currentTotal = parseInt(this.totalFiles.textContent) || 0;
        const newTotal = currentTotal + result.totalMoved;
        
        this.lastOrganized.textContent = now;
        this.totalFiles.textContent = newTotal.toString();
        
        localStorage.setItem('totalFiles', newTotal.toString());
        localStorage.setItem('lastOrganized', now);
    }

    showToast(title, message, type = 'info') {
        const settings = this.getSettings();
        if (!settings.showNotifications) return;
        
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'bx bx-check-circle',
            error: 'bx bx-error',
            warning: 'bx bx-error-circle',
            info: 'bx bx-info-circle'
        };

        toast.innerHTML = `
            <div class="toast-icon">
                <i class="${icons[type]}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
        `;

        toastContainer.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 100);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 5000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ModernFolderOrganizer();
});