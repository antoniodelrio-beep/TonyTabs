// TonyTabs Application v1.1
const APP_VERSION = '1.1';

// Class to handle tab operations
class TabManager {
    constructor() {
        // Cargar datos de localStorage
        const savedTabs = JSON.parse(localStorage.getItem('tonyTabs')) || [];
        
        // Asegurar que todas las pestañas de tablatura tengan el color de texto correcto
        this.tabs = savedTabs.map(tab => {
            if (tab.type === 'tablature' && tab.content) {
                // Verificar si el contenido ya tiene el estilo de color
                if (!tab.content.includes('color: var(--text-color)')) {
                    // Extraer el contenido de la etiqueta pre
                    const preRegex = /<pre[^>]*>([\s\S]*?)<\/pre>/;
                    const match = preRegex.exec(tab.content);
                    if (match && match[1]) {
                        // Actualizar el contenido con el estilo de color
                        tab.content = `<pre style="font-family: monospace; white-space: pre; overflow-x: auto; color: var(--text-color);">${match[1]}</pre>`;
                    }
                }
            }
            return tab;
        });
        
        this.currentTabId = localStorage.getItem('currentTabId') || null;
        this.nextId = this.getNextId();
        this.isDarkTheme = localStorage.getItem('darkTheme') === 'true';
        this.activeFilter = localStorage.getItem('activeFilter') || 'all';
        
        // Variable para controlar si hay una edición en curso
        this.isEditingTab = false;
        
        // Apply theme from localStorage
        if (this.isDarkTheme) {
            document.body.classList.add('dark-theme');
        }
        
        // DOM elements
        this.tabList = document.getElementById('tabList');
        this.tabContent = document.getElementById('tabContent');
        this.addTabBtn = document.getElementById('addTabBtn');
        this.addTabModal = document.getElementById('addTabModal');
        this.editTabModal = document.getElementById('editTabModal');
        this.importTabsModal = document.getElementById('importTabsModal');
        this.importTablatureModal = document.getElementById('importTablatureModal');
        this.searchInput = document.getElementById('searchTabs');
        this.exportTabsBtn = document.getElementById('exportTabsBtn');
        this.importTabsBtn = document.getElementById('importTabsBtn');
        this.importTablatureBtn = document.getElementById('importTablatureBtn');
        this.toggleThemeBtn = document.getElementById('toggleThemeBtn');
        this.cancelImportBtn = document.getElementById('cancelImportBtn');
        this.cancelTablatureBtn = document.getElementById('cancelTablatureBtn');
        
        // Filter tabs
        this.allTabsFilter = document.getElementById('allTabsFilter');
        this.favoritesFilter = document.getElementById('favoritesFilter');
        
        // Form elements
        this.addTabForm = document.getElementById('addTabForm');
        this.editTabForm = document.getElementById('editTabForm');
        this.importTabsForm = document.getElementById('importTabsForm');
        this.importTablatureForm = document.getElementById('importTablatureForm');
        
        // Initialize rich text editors
        this.initRichTextEditors();
        
        // Modal close buttons
        const closeButtons = document.querySelectorAll('.close');
        
        // Initialize event listeners
        this.initEventListeners(closeButtons);
        
        // Render tabs
        this.renderTabs();
    }
    
    // Initialize rich text editors
    initRichTextEditors() {
        // Add tab editor
        this.addEditor = new Quill('#tabContentEditor', {
            theme: 'snow',
            modules: {
                toolbar: [
                    ['bold', 'italic', 'underline', 'strike'],
                    ['blockquote', 'code-block'],
                    [{ 'header': 1 }, { 'header': 2 }],
                    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                    [{ 'color': [] }, { 'background': [] }],
                    ['link', 'image'],
                    ['clean']
                ]
            },
            placeholder: 'Enter your content here...'
        });
        
        // Edit tab editor
        this.editEditor = new Quill('#editTabContentEditor', {
            theme: 'snow',
            modules: {
                toolbar: [
                    ['bold', 'italic', 'underline', 'strike'],
                    ['blockquote', 'code-block'],
                    [{ 'header': 1 }, { 'header': 2 }],
                    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                    [{ 'color': [] }, { 'background': [] }],
                    ['link', 'image'],
                    ['clean']
                ]
            }
        });
    }
    
    // Get the next available ID for a new tab
    getNextId() {
        if (this.tabs.length === 0) return 1;
        return Math.max(...this.tabs.map(tab => tab.id)) + 1;
    }
    
    // Initialize all event listeners
    initEventListeners(closeButtons) {
        // Add tab button click
        this.addTabBtn.addEventListener('click', () => this.openAddTabModal());
        
        // Search functionality
        this.searchInput.addEventListener('input', () => this.searchTabs());
        
        // Export and import
        this.exportTabsBtn.addEventListener('click', () => this.exportTabs());
        this.importTabsBtn.addEventListener('click', () => this.openImportModal());
        this.importTabsForm.addEventListener('submit', (e) => this.importTabs(e));
        this.cancelImportBtn.addEventListener('click', () => this.importTabsModal.style.display = 'none');
        
        // Tablature import
        this.importTablatureBtn.addEventListener('click', () => this.openImportTablatureModal());
        this.importTablatureForm.addEventListener('submit', (e) => this.importTablature(e));
        this.cancelTablatureBtn.addEventListener('click', () => this.importTablatureModal.style.display = 'none');
        
        // Theme toggle
        this.toggleThemeBtn.addEventListener('click', () => this.toggleTheme());
        
        // Tab filters
        this.allTabsFilter.addEventListener('click', () => this.setTabFilter('all'));
        this.favoritesFilter.addEventListener('click', () => this.setTabFilter('favorites'));
        
        // Close modal buttons
        closeButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                // Obtener el modal padre
                const modal = button.closest('.modal-compact');
                
                // Si es el modal de edición o creación, mostrar confirmación
                if (modal === this.addTabModal || modal === this.editTabModal) {
                    if (confirm('Are you sure you want to close without saving? Changes will be lost.')) {
                        modal.style.display = 'none';
                    }
                } else {
                    // Para otros modales, cerrar directamente
                    this.importTabsModal.style.display = 'none';
                    this.importTablatureModal.style.display = 'none';
                }
            });
        });
        
        // Close modals when clicking outside - solo para modales que no son de edición
        window.addEventListener('click', (e) => {
            // Mantener abiertos los modales de edición y creación de pestañas
            if (e.target === this.importTabsModal) {
                this.importTabsModal.style.display = 'none';
            }
            if (e.target === this.importTablatureModal) {
                this.importTablatureModal.style.display = 'none';
            }
        });
        
        // Form submissions
        this.addTabForm.addEventListener('submit', (e) => this.addTab(e));
        this.editTabForm.addEventListener('submit', (e) => this.updateTab(e));
        
        // Make modal content draggable
        this.makeModalsMovable();
    }
    
    // Make all modals movable
    makeModalsMovable() {
        const modals = [
            this.addTabModal,
            this.editTabModal,
            this.importTabsModal,
            this.importTablatureModal
        ];
        
        modals.forEach(modal => {
            if (!modal) return;
            
            // Para los nuevos modales compactos
            if (modal.classList.contains('modal-compact')) {
                const modalHeader = modal.querySelector('.modal-header');
                
                if (modalHeader) {
                    // Hacer que todo el modal sea arrastrable usando el header como controlador
                    this.makeElementDraggable(modal, modalHeader);
                }
            } 
            // Para modales clásicos (compatibilidad)
            else {
                const modalContent = modal.querySelector('.modal-content');
                const modalHeader = modal.querySelector('.modal-header');
                
                if (modalContent && modalHeader) {
                    modalHeader.addEventListener('mousedown', (e) => {
                        if (e.target.classList.contains('close')) return;
                        
                        // Reset position when opening
                        if (modalContent.style.position !== 'absolute') {
                            // Get current position
                            const rect = modalContent.getBoundingClientRect();
                            
                            // Set to absolute positioning
                            modalContent.style.position = 'absolute';
                            modalContent.style.margin = '0';
                            modalContent.style.top = rect.top + 'px';
                            modalContent.style.left = rect.left + 'px';
                        }
                        
                        this.makeElementDraggable(modalContent, modalHeader);
                    });
                }
            }
        });
    }
    
    // Open the modal to add a new tab
    openAddTabModal() {
        // Si ya hay una edición en curso, preguntar antes de abrir un nuevo modal
        if (this.isEditingTab && (this.editTabModal.style.display === 'block' || this.addTabModal.style.display === 'block')) {
            if (!confirm('You have unsaved changes. Are you sure you want to start a new tab?')) {
                return;
            }
        }
        
        document.getElementById('tabName').value = '';
        document.getElementById('artist').value = '';
        document.getElementById('youtubeLink').value = '';
        document.getElementById('spotifyLink').value = '';
        this.addEditor.root.innerHTML = '';
        this.addTabModal.style.display = 'block';
        
        // Marcamos que estamos en modo edición
        this.isEditingTab = true;
    }
    
    // Open the modal to edit an existing tab
    openEditTabModal(tabId) {
        // Si ya hay una edición en curso, preguntar antes de abrir un nuevo modal
        if (this.isEditingTab && (this.editTabModal.style.display === 'block' || this.addTabModal.style.display === 'block')) {
            if (!confirm('You have unsaved changes. Are you sure you want to edit a different tab?')) {
                return;
            }
        }
        
        const tab = this.tabs.find(tab => tab.id === tabId);
        if (!tab) return;
        
        document.getElementById('editTabId').value = tab.id;
        document.getElementById('editTabName').value = tab.name;
        document.getElementById('editArtist').value = tab.artist || '';
        document.getElementById('editYoutubeLink').value = tab.youtubeLink || '';
        document.getElementById('editSpotifyLink').value = tab.spotifyLink || '';
        document.getElementById('editTabIsFavorite').checked = tab.isFavorite || false;
        this.editEditor.root.innerHTML = tab.content;
        this.editTabModal.style.display = 'block';
        
        // Marcamos que estamos en modo edición
        this.isEditingTab = true;
    }
    
    // Open import tablature modal
    openImportTablatureModal() {
        document.getElementById('tablatureName').value = '';
        document.getElementById('tablatureArtist').value = '';
        document.getElementById('youtubeLink').value = '';
        document.getElementById('spotifyLink').value = '';
        document.getElementById('tablatureContent').value = '';
        document.getElementById('tablatureFile').value = '';
        
        // Setup tablature source radio buttons
        const sourceRadios = document.querySelectorAll('input[name="tablatureSource"]');
        sourceRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.value === 'text') {
                    document.getElementById('tablatureTextGroup').style.display = 'block';
                    document.getElementById('tablatureFileGroup').style.display = 'none';
                } else {
                    document.getElementById('tablatureTextGroup').style.display = 'none';
                    document.getElementById('tablatureFileGroup').style.display = 'block';
                }
            });
        });
        
        this.importTablatureModal.style.display = 'block';
    }
    
    // Add a new tab
    addTab(e) {
        e.preventDefault();
        
        const name = document.getElementById('tabName').value;
        const artist = document.getElementById('artist').value;
        const youtubeLink = document.getElementById('youtubeLink').value;
        const spotifyLink = document.getElementById('spotifyLink').value;
        const content = this.addEditor.root.innerHTML;
        const isFavorite = document.getElementById('tabIsFavorite')?.checked || false;
        
        const newTab = {
            id: this.nextId++,
            name,
            artist,
            content,
            youtubeLink,
            spotifyLink,
            isFavorite,
            createdAt: new Date().toISOString()
        };
        
        this.tabs.push(newTab);
        this.saveToLocalStorage();
        this.renderTabs();
        this.switchTab(newTab.id);
        
        // Resetear el estado de edición
        this.isEditingTab = false;
        this.addTabModal.style.display = 'none';
    }
    
    // Update an existing tab
    updateTab(e) {
        e.preventDefault();
        
        const id = parseInt(document.getElementById('editTabId').value);
        const name = document.getElementById('editTabName').value;
        const artist = document.getElementById('editArtist').value;
        const youtubeLink = document.getElementById('editYoutubeLink').value;
        const spotifyLink = document.getElementById('editSpotifyLink').value;
        const content = this.editEditor.root.innerHTML;
        const isFavorite = document.getElementById('editTabIsFavorite')?.checked || false;
        
        const tabIndex = this.tabs.findIndex(tab => tab.id === id);
        if (tabIndex === -1) return;
        
        this.tabs[tabIndex] = {
            ...this.tabs[tabIndex],
            name,
            artist,
            content,
            youtubeLink,
            spotifyLink,
            isFavorite,
            updatedAt: new Date().toISOString()
        };
        
        this.saveToLocalStorage();
        this.renderTabs();
        this.renderTabContent(id);
        
        // Resetear el estado de edición
        this.isEditingTab = false;
        this.editTabModal.style.display = 'none';
    }
    
    // Delete a tab
    deleteTab(tabId) {
        if (!confirm('Are you sure you want to delete this tab?')) return;
        
        this.tabs = this.tabs.filter(tab => tab.id !== tabId);
        
        if (this.currentTabId === tabId) {
            this.currentTabId = this.tabs.length > 0 ? this.tabs[0].id : null;
        }
        
        this.saveToLocalStorage();
        this.renderTabs();
        
        if (this.currentTabId) {
            this.renderTabContent(this.currentTabId);
        } else {
            this.renderWelcomeScreen();
        }
    }
    
    // Switch to a different tab
    switchTab(tabId) {
        // Si hay una edición en curso, preguntar antes de cambiar de pestaña
        if (this.isEditingTab && (this.editTabModal.style.display === 'block' || this.addTabModal.style.display === 'block')) {
            if (!confirm('You have unsaved changes. Are you sure you want to switch tabs?')) {
                return;
            }
            // Si el usuario acepta cambiar, cerramos los modales y reseteamos el estado
            this.editTabModal.style.display = 'none';
            this.addTabModal.style.display = 'none';
            this.isEditingTab = false;
        }
        
        this.currentTabId = tabId;
        localStorage.setItem('currentTabId', tabId);
        
        // Update active tab styling
        const tabItems = document.querySelectorAll('.tab-item');
        tabItems.forEach(item => {
            item.classList.remove('active');
            if (parseInt(item.dataset.id) === tabId) {
                item.classList.add('active');
            }
        });
        
        this.renderTabContent(tabId);
    }
    
    // Render the content of the active tab
    renderTabContent(tabId) {
        // Cancel any existing scroll animation from previous tab
        if (window.currentScrollAnimationId) {
            cancelAnimationFrame(window.currentScrollAnimationId);
            window.currentScrollAnimationId = null;
        }
        
        const tab = this.tabs.find(tab => tab.id === tabId);
        if (!tab) return this.renderWelcomeScreen();
        
        // Verificar el tipo de pestaña y asegurarse de que tenga el campo type
        if (!tab.type) {
            tab.type = 'tablature'; // Por defecto, consideramos que es una tablatura
        }
        
        let musicLinksHtml = '';
        let youtubeEmbedHtml = '';
        let spotifyEmbedHtml = '';
        
        // Add YouTube and Spotify links if they exist
        if (tab.youtubeLink || tab.spotifyLink) {
            musicLinksHtml = '<div class="music-links">';
            
            if (tab.youtubeLink) {
                // Extract YouTube video ID for direct link
                let directVideoId = '';
                try {
                    if (tab.youtubeLink.includes('youtu.be/')) {
                        directVideoId = tab.youtubeLink.split('youtu.be/')[1].split('?')[0];
                    } else if (tab.youtubeLink.includes('youtube.com/watch')) {
                        const urlParams = new URLSearchParams(tab.youtubeLink.split('?')[1]);
                        directVideoId = urlParams.get('v');
                    } else if (tab.youtubeLink.includes('youtube.com/embed/')) {
                        directVideoId = tab.youtubeLink.split('youtube.com/embed/')[1].split('?')[0];
                    }
                } catch (error) {
                    console.error('Error extracting YouTube ID:', error);
                }
                
                // Enlace para mostrar en la interfaz incrustada
                musicLinksHtml += `
                    <a href="#" class="music-link youtube-link" id="toggleYoutubeBtn">
                        <i class="fab fa-youtube"></i> <span class="toggle-text">Show YouTube</span>
                    </a>
                `;
                
                // Enlace para abrir directamente en YouTube
                if (directVideoId) {
                    musicLinksHtml += `
                        <a href="https://www.youtube.com/watch?v=${directVideoId}" target="_blank" class="music-link youtube-link-external">
                            <i class="fas fa-external-link-alt"></i> <span class="toggle-text">Ver en YouTube</span>
                        </a>
                    `;
                }
                
                // Extract YouTube video ID from link
                let videoId = '';
                try {
                    if (!tab.youtubeLink) {
                        console.error('YouTube link is empty');
                    } else if (tab.youtubeLink.includes('youtu.be/')) {
                        // Formato corto: https://youtu.be/XXXXXXXXXXX
                        videoId = tab.youtubeLink.split('youtu.be/')[1].split('?')[0];
                    } else if (tab.youtubeLink.includes('youtube.com/watch')) {
                        // Formato largo: https://www.youtube.com/watch?v=XXXXXXXXXXX
                        const urlParams = new URLSearchParams(tab.youtubeLink.split('?')[1]);
                        videoId = urlParams.get('v');
                    } else if (tab.youtubeLink.includes('youtube.com/embed/')) {
                        // Formato embed: https://www.youtube.com/embed/XXXXXXXXXXX
                        videoId = tab.youtubeLink.split('youtube.com/embed/')[1].split('?')[0];
                    } else {
                        // Intentar extraer directamente si parece ser un ID de video
                        const possibleId = tab.youtubeLink.trim();
                        if (/^[a-zA-Z0-9_-]{11}$/.test(possibleId)) {
                            videoId = possibleId;
                        } else {
                            console.error('No se pudo identificar el formato del enlace de YouTube:', tab.youtubeLink);
                        }
                    }
                } catch (error) {
                    console.error('Error al procesar el enlace de YouTube:', error);
                }
                
                if (videoId) {
                    youtubeEmbedHtml = `
                        <div class="youtube-embed-container" style="display: none;">
                            <div class="youtube-embed-controls">
                                <button id="closeYoutubeBtn"><i class="fas fa-times"></i></button>
                            </div>
                            <div class="youtube-content-wrapper" style="position: relative;">
                                <iframe 
                                    id="youtube-iframe"
                                    width="100%" 
                                    height="100%" 
                                    src="https://www.youtube.com/embed/${videoId}?enablejsapi=1" 
                                    title="YouTube video player" 
                                    frameborder="0" 
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                    allowfullscreen>
                                </iframe>
                                <div class="youtube-fallback" style="display: none;">
                                    <p>El video no se puede reproducir incrustado.</p>
                                    <p>Esto puede deberse a restricciones del video o de conectividad.</p>
                                    <a href="https://www.youtube.com/watch?v=${videoId}" target="_blank" class="button youtube-link-external">
                                        <i class="fab fa-youtube"></i> Ver en YouTube
                                    </a>
                                </div>
                            </div>
                        </div>
                    `;
                } else if (tab.youtubeLink) {
                    // Mostrar un mensaje de error si no se pudo extraer el ID pero hay un enlace
                    youtubeEmbedHtml = `
                        <div class="youtube-embed-container" style="display: none;">
                            <div class="youtube-embed-controls">
                                <button id="closeYoutubeBtn"><i class="fas fa-times"></i></button>
                            </div>
                            <div class="youtube-error">
                                <p>No se pudo cargar el video. El enlace proporcionado no es válido.</p>
                                <p>Enlace: ${tab.youtubeLink}</p>
                                <p>Por favor, usa un enlace de YouTube con formato:</p>
                                <ul>
                                    <li>https://www.youtube.com/watch?v=XXXXXXXXXXX</li>
                                    <li>https://youtu.be/XXXXXXXXXXX</li>
                                </ul>
                                <a href="${tab.youtubeLink}" target="_blank" class="youtube-external-link">
                                    <i class="fab fa-youtube"></i> Intenta ver en YouTube
                                </a>
                            </div>
                        </div>
                    `;
                }
            }
            
            if (tab.spotifyLink) {
                // Generar enlace para abrir Spotify en la página
                musicLinksHtml += `
                    <a href="#" class="music-link spotify-link" id="toggleSpotifyBtn">
                        <i class="fab fa-spotify"></i> <span class="toggle-text">Show Spotify</span>
                    </a>
                `;
                
                // Extraer el ID de la canción de Spotify
                let spotifyTrackId = '';
                if (tab.spotifyLink.includes('spotify.com/track/')) {
                    spotifyTrackId = tab.spotifyLink.split('track/')[1];
                    const questionMarkPosition = spotifyTrackId.indexOf('?');
                    if (questionMarkPosition !== -1) {
                        spotifyTrackId = spotifyTrackId.substring(0, questionMarkPosition);
                    }
                }
                
                if (spotifyTrackId) {
                    // Crear el HTML para el embed de Spotify
                    spotifyEmbedHtml = `
                        <div class="spotify-embed-container" style="display: none;">
                            <div class="embed-controls">
                                <button id="closeSpotifyBtn"><i class="fas fa-times"></i></button>
                            </div>
                            <iframe 
                                src="https://open.spotify.com/embed/track/${spotifyTrackId}?utm_source=generator" 
                                width="100%" 
                                height="100%" 
                                frameborder="0" 
                                allowfullscreen="" 
                                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
                                loading="lazy">
                            </iframe>
                        </div>
                    `;
                }
            }
            
            musicLinksHtml += '</div>';
        }
        
        const contentWithControls = tab.type === 'tablature' 
            ? `
                <div class="tablature-container" id="tablatureContainer">
                    <div class="tablature-header">
                        <div class="scroll-controls">
                            <label for="scrollSpeed">Auto-scroll: </label>
                            <input type="range" id="scrollSpeed" min="0" max="10" value="0" class="scroll-speed">
                            <span class="scroll-speed-value">Off</span>
                        </div>
                    </div>
                    ${this.renderExtractedChords(tab)}
                    <div class="scrollable-content" id="scrollableContent" style="color: var(--text-color);">
                        ${tab.content}
                    </div>
                </div>
            `
            : `<div class="tab-content-item">${tab.content}</div>`;
        
        this.tabContent.innerHTML = `
            ${musicLinksHtml}
            ${youtubeEmbedHtml}
            ${spotifyEmbedHtml}
            ${contentWithControls}
        `;
        
        // Add event listeners for YouTube embed toggle
        if (tab.youtubeLink) {
            const toggleBtn = document.getElementById('toggleYoutubeBtn');
            const closeBtn = document.getElementById('closeYoutubeBtn');
            const youtubeContainer = document.querySelector('.youtube-embed-container');
            
            if (toggleBtn && youtubeContainer && closeBtn) {
                toggleBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const isShown = youtubeContainer.style.display === 'block';
                    youtubeContainer.style.display = isShown ? 'none' : 'block';
                    
                    const toggleText = toggleBtn.querySelector('.toggle-text');
                    if (toggleText) {
                        toggleText.textContent = isShown ? 'Show YouTube' : 'Hide YouTube';
                    }
                    
                    // Si estamos mostrando el contenedor y tiene un iframe, recargar el src para forzar la carga
                    if (!isShown) {
                        const iframe = youtubeContainer.querySelector('iframe');
                        const fallbackElement = youtubeContainer.querySelector('.youtube-fallback');
                        
                        // Asegurarse de que el fallback esté oculto inicialmente
                        if (fallbackElement) fallbackElement.style.display = 'none';
                        
                        if (iframe && iframe.src) {
                            // Configurar un detector de errores para el iframe
                            iframe.onerror = function() {
                                console.log("Error de carga de iframe detectado");
                                if (fallbackElement) fallbackElement.style.display = 'flex';
                            };
                            
                            // Verificar si se puede cargar el iframe después de un tiempo
                            setTimeout(() => {
                                try {
                                    // Verificar si el iframe está accesible
                                    if (iframe.contentWindow) {
                                        // Intentar acceder al contenido (esto puede arrojar un error de seguridad)
                                        try {
                                            if (iframe.contentWindow.document.body.innerHTML === '') {
                                                console.log("Iframe vacío detectado");
                                                if (fallbackElement) fallbackElement.style.display = 'flex';
                                            }
                                        } catch (e) {
                                            // Error de seguridad de origen cruzado es normal, pero significa que el iframe cargó
                                            console.log("Error de seguridad al acceder al iframe (esto es normal):", e);
                                        }
                                    } else {
                                        console.log("contentWindow no disponible");
                                        if (fallbackElement) fallbackElement.style.display = 'flex';
                                    }
                                } catch (e) {
                                    // Si hay un error, mostrar el respaldo
                                    console.error('No se pudo acceder al iframe:', e);
                                    if (fallbackElement) fallbackElement.style.display = 'flex';
                                }
                            }, 2000);
                            
                            // También verificar si el contenido real se cargó usando un método más confiable
                            window.addEventListener('message', function(event) {
                                // Solo procesar mensajes de YouTube
                                if (event.origin !== 'https://www.youtube.com') return;
                                
                                try {
                                    const data = JSON.parse(event.data);
                                    // Si recibimos un evento de error, mostrar el respaldo
                                    if (data.event === 'onError') {
                                        console.log("Error de YouTube detectado via postMessage");
                                        if (fallbackElement) fallbackElement.style.display = 'flex';
                                    }
                                } catch (e) {
                                    // No es un mensaje JSON, ignorar
                                }
                            });
                            
                            // Forzar recarga del iframe
                            const currentSrc = iframe.src;
                            iframe.src = '';
                            setTimeout(() => {
                                iframe.src = currentSrc;
                            }, 100);
                        }
                    }
                    
                    // Ocultar el contenedor de Spotify si está visible
                    const spotifyContainer = document.querySelector('.spotify-embed-container');
                    if (spotifyContainer && spotifyContainer.style.display === 'block') {
                        spotifyContainer.style.display = 'none';
                        const spotifyToggleBtn = document.getElementById('toggleSpotifyBtn');
                        if (spotifyToggleBtn) {
                            const spotifyToggleText = spotifyToggleBtn.querySelector('.toggle-text');
                            if (spotifyToggleText) {
                                spotifyToggleText.textContent = 'Show Spotify';
                            }
                        }
                    }
                });
                
                closeBtn.addEventListener('click', () => {
                    youtubeContainer.style.display = 'none';
                    const toggleText = toggleBtn.querySelector('.toggle-text');
                    if (toggleText) {
                        toggleText.textContent = 'Show YouTube';
                    }
                });
                
                // Hacer que el contenedor de YouTube sea arrastrable
                this.makeElementDraggable(youtubeContainer);
            }
        }
        
        // Add event listeners for Spotify embed toggle
        if (tab.spotifyLink) {
            const toggleBtn = document.getElementById('toggleSpotifyBtn');
            const closeBtn = document.getElementById('closeSpotifyBtn');
            const spotifyContainer = document.querySelector('.spotify-embed-container');
            
            if (toggleBtn && spotifyContainer && closeBtn) {
                toggleBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const isShown = spotifyContainer.style.display === 'block';
                    spotifyContainer.style.display = isShown ? 'none' : 'block';
                    
                    const toggleText = toggleBtn.querySelector('.toggle-text');
                    if (toggleText) {
                        toggleText.textContent = isShown ? 'Show Spotify' : 'Hide Spotify';
                    }
                    
                    // Ocultar el contenedor de YouTube si está visible
                    const youtubeContainer = document.querySelector('.youtube-embed-container');
                    if (youtubeContainer && youtubeContainer.style.display === 'block') {
                        youtubeContainer.style.display = 'none';
                        const youtubeToggleBtn = document.getElementById('toggleYoutubeBtn');
                        if (youtubeToggleBtn) {
                            const youtubeToggleText = youtubeToggleBtn.querySelector('.toggle-text');
                            if (youtubeToggleText) {
                                youtubeToggleText.textContent = 'Show YouTube';
                            }
                        }
                    }
                });
                
                closeBtn.addEventListener('click', () => {
                    spotifyContainer.style.display = 'none';
                    const toggleText = toggleBtn.querySelector('.toggle-text');
                    if (toggleText) {
                        toggleText.textContent = 'Show Spotify';
                    }
                });
                
                // Hacer que el contenedor de Spotify sea arrastrable
                this.makeElementDraggable(spotifyContainer);
            }
        }
        
        // Set up auto-scroll functionality for tablatures
        if (tab.type === 'tablature') {
            const scrollSpeedInput = document.getElementById('scrollSpeed');
            const scrollSpeedValue = document.querySelector('.scroll-speed-value');
            const scrollableContent = document.getElementById('scrollableContent');
            let scrollInterval = null;
            
            // Asegurarse de que todos los elementos necesarios existen
            if (!scrollSpeedInput || !scrollSpeedValue || !scrollableContent) {
                console.error('Missing elements for tablature scrolling');
                return;
            }
            
            // Resetear el valor inicial
            scrollSpeedInput.value = 0;
            scrollSpeedValue.textContent = 'Off';
            
            // Limpiar cualquier intervalo existente primero
            if (window.tabScrollInterval) {
                clearInterval(window.tabScrollInterval);
                window.tabScrollInterval = null;
            }
            
            scrollSpeedInput.addEventListener('input', () => {
                const speed = parseInt(scrollSpeedInput.value);
                
                // Limpiar intervalo existente
                if (window.tabScrollInterval) {
                    clearInterval(window.tabScrollInterval);
                    window.tabScrollInterval = null;
                }
                
                if (speed === 0) {
                    scrollSpeedValue.textContent = 'Off';
                    return;
                }
                
                // Mostrar la velocidad
                scrollSpeedValue.textContent = `${speed}`;
                
                // Configurar nuevo intervalo de desplazamiento
                // Mayor valor de velocidad = desplazamiento más rápido (menos retraso entre desplazamientos)
                const scrollDelay = 110 - (speed * 10); // 100ms a 10ms
                window.tabScrollInterval = setInterval(() => {
                    scrollableContent.scrollTop += 1;
                    
                    // Si llegamos al final, detener el desplazamiento
                    if (scrollableContent.scrollTop >= (scrollableContent.scrollHeight - scrollableContent.clientHeight)) {
                        clearInterval(window.tabScrollInterval);
                        window.tabScrollInterval = null;
                        scrollSpeedInput.value = 0;
                        scrollSpeedValue.textContent = 'Off';
                    }
                }, scrollDelay);
            });
        }
    }
    
    // Render the welcome screen when no tabs are active
    // Render the welcome screen when no tabs are active
    renderWelcomeScreen() {
        this.tabContent.innerHTML = `
            <div class="welcome-screen">
                <h2>Welcome to TonyTabs</h2>
                <p>Create a new tab to get started!</p>
            </div>
        `;
    }
    
    // Render all tabs in the sidebar
    renderTabs() {
        this.tabList.innerHTML = '';
        
        if (this.tabs.length === 0) {
            this.renderWelcomeScreen();
            return;
        }
        
        // Aplicar filtro si es necesario
        let filteredTabs = this.tabs;
        if (this.activeFilter === 'favorites') {
            filteredTabs = this.tabs.filter(tab => tab.isFavorite);
        }
        
        // Actualizar clases de los botones de filtro
        this.updateFilterButtons();
        
        // Si no hay pestañas después del filtro, mostrar mensaje
        if (filteredTabs.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'empty-filter-message';
            emptyMessage.innerHTML = '<p>No hay pestañas favoritas</p>';
            this.tabList.appendChild(emptyMessage);
            return;
        }
        
        filteredTabs.forEach(tab => {
            const tabItem = document.createElement('div');
            tabItem.className = `tab-item ${tab.id === this.currentTabId ? 'active' : ''}`;
            tabItem.dataset.id = tab.id;
            
            // Usar el campo artist si existe, o extraerlo del nombre
            const artist = tab.artist || '';
            const title = tab.name || '';
            
            // Prepare media icons HTML if there are media links
            let mediaIconsHtml = '';
            if (tab.youtubeLink || tab.spotifyLink) {
                mediaIconsHtml = '<div class="tab-media-icons">';
                
                if (tab.youtubeLink) {
                    mediaIconsHtml += '<span class="tab-media-icon youtube" title="Has YouTube link"><i class="fab fa-youtube"></i></span>';
                }
                
                if (tab.spotifyLink) {
                    mediaIconsHtml += '<span class="tab-media-icon spotify" title="Has Spotify link"><i class="fab fa-spotify"></i></span>';
                }
                
                mediaIconsHtml += '</div>';
            }
            
            tabItem.innerHTML = `
                <div class="tab-content-wrapper">
                    <div class="tab-info">
                        <span class="tab-artist">${artist}</span>
                        <span class="tab-name">${title}</span>
                    </div>
                    <div class="tab-action-row">${mediaIconsHtml}
                        <div class="tab-actions">
                            <span class="favorite-btn ${tab.isFavorite ? 'active' : ''}" title="${tab.isFavorite ? 'Remove from favorites' : 'Add to favorites'}">
                                <i class="fas fa-star"></i>
                            </span>
                            <button class="edit-btn" title="Edit"><i class="fas fa-edit"></i></button>
                            <button class="delete-btn" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </div>
                </div>
            `;
            
            // Add event listeners for tab actions
            tabItem.querySelector('.tab-info').addEventListener('click', () => {
                this.switchTab(tab.id);
            });
            
            const favoriteBtn = tabItem.querySelector('.favorite-btn');
            favoriteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleFavorite(tab.id);
            });
            
            tabItem.querySelector('.edit-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.openEditTabModal(tab.id);
            });
            
            tabItem.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteTab(tab.id);
            });
            
            this.tabList.appendChild(tabItem);
        });
        
        // If there's a current tab, render its content
        if (this.currentTabId) {
            this.renderTabContent(this.currentTabId);
        } else if (this.tabs.length > 0) {
            // If no current tab but tabs exist, select the first one
            this.switchTab(this.tabs[0].id);
        }
    }
    
    // Save tabs to localStorage
    saveToLocalStorage() {
        localStorage.setItem('tonyTabs', JSON.stringify(this.tabs));
    }
    
    // Search tabs based on input
    searchTabs() {
        const searchTerm = this.searchInput.value.toLowerCase();
        const tabItems = this.tabList.querySelectorAll('.tab-item');
        
        tabItems.forEach(item => {
            const tabName = item.querySelector('.tab-name').textContent.toLowerCase();
            const tabId = parseInt(item.dataset.id);
            const tab = this.tabs.find(t => t.id === tabId);
            const tabContent = tab ? tab.content.toLowerCase() : '';
            
            if (tabName.includes(searchTerm) || tabContent.includes(searchTerm)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }
    
    // Export tabs to a JSON file
    exportTabs() {
        const dataStr = JSON.stringify(this.tabs, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = 'tonytabs-backup-' + new Date().toISOString().split('T')[0] + '.json';
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }
    
    // Open import modal
    openImportModal() {
        this.importTabsModal.style.display = 'block';
    }
    
    // Import tabs from a JSON file
    importTabs(e) {
        e.preventDefault();
        
        const fileInput = document.getElementById('importFile');
        const file = fileInput.files[0];
        
        if (!file) {
            alert('Please select a file to import');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedTabs = JSON.parse(event.target.result);
                
                if (!Array.isArray(importedTabs)) {
                    throw new Error('Invalid format: The file does not contain a valid tabs array');
                }
                
                const importOption = document.querySelector('input[name="importOption"]:checked').value;
                
                if (importOption === 'replace') {
                    this.tabs = importedTabs;
                    this.nextId = this.getNextId();
                } else {
                    // Append and ensure unique IDs
                    const startId = this.nextId;
                    importedTabs.forEach((tab, index) => {
                        this.tabs.push({
                            ...tab,
                            id: startId + index,
                            importedAt: new Date().toISOString()
                        });
                    });
                    this.nextId = this.getNextId();
                }
                
                this.saveToLocalStorage();
                this.renderTabs();
                this.importTabsModal.style.display = 'none';
                
                alert(`Successfully imported ${importedTabs.length} tabs`);
            } catch (error) {
                alert(`Error importing tabs: ${error.message}`);
            }
        };
        
        reader.readAsText(file);
    }
    
    // Import tablature from form
    importTablature(e) {
        e.preventDefault();
        
        const name = document.getElementById('tablatureName').value;
        const artist = document.getElementById('tablatureArtist').value;
        const youtubeLink = document.getElementById('youtubeLink').value;
        const spotifyLink = document.getElementById('spotifyLink').value;
        const tablatureSource = document.querySelector('input[name="tablatureSource"]:checked').value;
        
        if (tablatureSource === 'text') {
            // Get content from textarea
            const tablatureContent = document.getElementById('tablatureContent').value;
            if (!tablatureContent) {
                alert('Please enter tablature content');
                return false;
            }
            this.createTablatureTab(name, artist, youtubeLink, spotifyLink, tablatureContent);
        } else {
            // Get content from file
            const fileInput = document.getElementById('tablatureFile');
            if (!fileInput.files.length) {
                alert('Please select a file');
                return false;
            }
            
            const file = fileInput.files[0];
            const reader = new FileReader();
            
            reader.onload = (event) => {
                const tablatureContent = event.target.result;
                this.createTablatureTab(name, artist, youtubeLink, spotifyLink, tablatureContent);
            };
            
            reader.readAsText(file);
        }
        
        this.importTablatureModal.style.display = 'none';
        return false;
    }
    
    // Create a new tablature tab
    createTablatureTab(name, artist, youtubeLink, spotifyLink, content) {
        // Format the tablature with monospace font and ensure text color is visible
        const formattedContent = `<pre style="font-family: monospace; white-space: pre; overflow-x: auto; color: var(--text-color);">${content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`;
        
        // Extraer acordes del contenido
        const chords = this.extractChordsFromTablature(content);
        
        const newTab = {
            id: this.nextId++,
            name,
            artist,
            content: formattedContent,
            youtubeLink,
            spotifyLink,
            isFavorite: false,
            createdAt: new Date().toISOString(),
            type: 'tablature',
            chords: chords
        };
        
        this.tabs.push(newTab);
        this.saveToLocalStorage();
        this.renderTabs();
        this.switchTab(newTab.id);
    }
    
    // Render extracted chords
    renderExtractedChords(tab) {
        try {
            // Si no hay acordes o no existen, intentar extraerlos del contenido
            if (!tab.chords || tab.chords.length === 0) {
                // Extraer el texto del HTML
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = tab.content || '';
                const textContent = tempDiv.textContent || tempDiv.innerText || '';
                
                tab.chords = this.extractChordsFromTablature(textContent);
                
                // Guardar los acordes extraídos
                const tabIndex = this.tabs.findIndex(t => t.id === tab.id);
                if (tabIndex !== -1) {
                    this.tabs[tabIndex].chords = tab.chords;
                    this.saveToLocalStorage();
                }
            }
            
            if (!tab.chords || tab.chords.length === 0) {
                return ''; // No se encontraron acordes
            }
            
            // Crear HTML para los acordes
            let chordsHtml = '<div class="extracted-chords"><span class="extracted-chords-title">Acordes:</span>';
            
            tab.chords.forEach(chord => {
                chordsHtml += `<span class="chord-tag">${chord}</span>`;
            });
            
            chordsHtml += '</div>';
            
            return chordsHtml;
        } catch (error) {
            console.error('Error rendering chords:', error);
            return ''; // En caso de error, no mostrar acordes
        }
    }
    
    // Extract chords from tablature content
    extractChordsFromTablature(content) {
        // Si el contenido es null o undefined, retornar un array vacío
        if (!content) {
            return [];
        }
        
        // Asegurarse de que el contenido sea una cadena
        if (typeof content !== 'string') {
            content = String(content);
        }
        
        // Patrones de acordes comunes (mayúsculas, minúsculas, séptimas, mayores, menores, etc.)
        const chordPattern = /\b([A-G][#b]?(?:maj|min|m|aug|dim|sus[24]|add\d|[2-9]|7|maj7|m7|mM7|7sus[24]|7\+|7b5|7#5|7b9|7#9|11|13)?)\b/g;
        
        // Extraer todos los acordes únicos
        const matches = content.match(chordPattern) || [];
        const uniqueChords = [...new Set(matches)];
        
        // Ordenar los acordes alfabéticamente
        return uniqueChords.sort();
    }
    
    // Toggle between dark and light theme
    toggleTheme() {
        this.isDarkTheme = !this.isDarkTheme;
        
        if (this.isDarkTheme) {
            document.body.classList.add('dark-theme');
            this.toggleThemeBtn.innerHTML = '<i class="fas fa-sun"></i>';
        } else {
            document.body.classList.remove('dark-theme');
            this.toggleThemeBtn.innerHTML = '<i class="fas fa-moon"></i>';
        }
        
        localStorage.setItem('darkTheme', this.isDarkTheme);
    }
    
    // Set the active tab filter
    setTabFilter(filter) {
        if (filter === 'all' || filter === 'favorites') {
            this.activeFilter = filter;
            localStorage.setItem('activeFilter', filter);
            this.renderTabs();
        }
    }
    
    // Update filter button styles
    updateFilterButtons() {
        this.allTabsFilter.classList.toggle('active', this.activeFilter === 'all');
        this.favoritesFilter.classList.toggle('active', this.activeFilter === 'favorites');
    }
    
    // Toggle favorite status for a tab
    toggleFavorite(tabId) {
        const tabIndex = this.tabs.findIndex(tab => tab.id === tabId);
        if (tabIndex !== -1) {
            // Inicializar la propiedad isFavorite si no existe
            if (typeof this.tabs[tabIndex].isFavorite === 'undefined') {
                this.tabs[tabIndex].isFavorite = false;
            }
            
            // Toggle the favorite status
            this.tabs[tabIndex].isFavorite = !this.tabs[tabIndex].isFavorite;
            
            // Save to localStorage and re-render
            this.saveToLocalStorage();
            this.renderTabs();
        }
    }
    
    // Extract artist and title from tab name
    extractArtistAndTitle(tabName) {
        // Default values
        let artist = '';
        let title = tabName;
        
        // Check for common separators: hyphen, en dash, em dash
        const separators = [' - ', ' – ', ' — '];
        for (const separator of separators) {
            if (tabName.includes(separator)) {
                const parts = tabName.split(separator);
                artist = parts[0].trim();
                title = parts.slice(1).join(separator).trim();
                return { artist, title };
            }
        }
        
        // If no separator found, check if there's a "by" keyword
        const byMatch = tabName.match(/(.+)\s+by\s+(.+)/i);
        if (byMatch) {
            title = byMatch[1].trim();
            artist = byMatch[2].trim();
            return { artist, title };
        }
        
        // Return original with empty artist if no pattern matches
        return { artist, title };
    }
    
    // Hacer que un elemento sea arrastrable
    makeElementDraggable(element, dragHandle = null) {
        if (!element) return;
        
        let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
        
        // El elemento donde se debe hacer clic para arrastrar (puede ser el propio elemento o un controlador específico)
        const handle = dragHandle || element;
        
        // Asegurarse de que el iframe no interfiera con el arrastre
        const iframe = element.querySelector('iframe');
        if (iframe) {
            iframe.style.pointerEvents = 'none'; // Desactivar interacciones con el iframe durante el arrastre
        }
        
        handle.onmousedown = dragMouseDown;
        
        function dragMouseDown(e) {
            e = e || window.event;
            e.preventDefault();
            
            // Si hacemos clic en un botón o en un enlace dentro del controlador, no arrastramos
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A' || e.target.closest('button') || e.target.closest('a')) {
                return;
            }
            
            // Obtener la posición del cursor al inicio
            pos3 = e.clientX;
            pos4 = e.clientY;
            
            document.onmouseup = closeDragElement;
            document.onmousemove = elementDrag;
            
            // Reactivar las interacciones con el iframe al soltar
            if (iframe) {
                iframe.style.pointerEvents = 'none';
            }
        }
        
        function elementDrag(e) {
            e = e || window.event;
            e.preventDefault();
            
            // Calcular la nueva posición
            pos1 = pos3 - e.clientX;
            pos2 = pos4 - e.clientY;
            pos3 = e.clientX;
            pos4 = e.clientY;
            
            // Establecer la nueva posición
            element.style.top = (element.offsetTop - pos2) + "px";
            element.style.left = (element.offsetLeft - pos1) + "px";
        }
        
        function closeDragElement() {
            // Detener el movimiento al soltar el mouse
            document.onmouseup = null;
            document.onmousemove = null;
            
            // Reactivar las interacciones con el iframe
            if (iframe) {
                setTimeout(() => {
                    iframe.style.pointerEvents = 'auto';
                }, 100);
            }
        }
    }
    
    // Hacer que un elemento sea redimensionable manualmente
    makeElementResizable(element, startEvent) {
        if (!element) return;
        
        let startX = startEvent.clientX;
        let startY = startEvent.clientY;
        let startWidth = element.offsetWidth;
        let startHeight = element.offsetHeight;
        
        function resize(e) {
            // Calcular nuevas dimensiones
            const width = startWidth + e.clientX - startX;
            const height = startHeight + e.clientY - startY;
            
            // Aplicar límites mínimos
            element.style.width = Math.max(300, width) + 'px';
            element.style.height = Math.max(200, height) + 'px';
        }
        
        function stopResize() {
            document.removeEventListener('mousemove', resize);
            document.removeEventListener('mouseup', stopResize);
        }
        
        document.addEventListener('mousemove', resize);
        document.addEventListener('mouseup', stopResize);
    }
}

// Initialize the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    const tabManager = new TabManager();
    
    // Update theme button icon based on current theme
    if (tabManager.isDarkTheme) {
        tabManager.toggleThemeBtn.innerHTML = '<i class="fas fa-sun"></i>';
    }
});
