/**
 * Главный класс приложения - объединяет все модули
 */
class WarehouseApp {
    constructor() {
        this.auth = new Auth();
        this.currentSection = 'dashboard';

        // Инициализация модулей
        this.api = new APIClient(this.auth);
        this.utils = Utils;
        this.errorHandler = new ErrorHandler(this.utils);
        this.themeManager = new ThemeManager();
        this.i18n = new I18nManager();
        this.chartsManager = new ChartsManager();
        this.exportManager = new ExportManager(this.utils, this.i18n);
        this.productsManager = new ProductsManager(this.api, this.auth, this.utils, this.i18n);
        this.usersManager = new UsersManager(this.api, this.auth, this.utils, this.i18n);
        this.operationsManager = new OperationsManager(this.api, this.auth, this.utils, this.productsManager, this.i18n);
        this.reportsManager = new ReportsManager(this.api, this.auth, this.utils, this.chartsManager, this.exportManager, this.errorHandler, this.i18n);
        this.dashboardManager = new DashboardManager(this.api, this.auth, this.utils, this.i18n);
        this.navigationManager = new NavigationManager(this.auth, this.utils, this.i18n);

        this.init();
    }

    async init() {
        if (!this.auth.isAuthenticated()) {
            window.location.href = '/login';
            return;
        }

        await this.loadInitialData();
        this.navigationManager.setupNavigation();
        this.setupEventListeners();
        this.showSection('dashboard');

        // Инициализация темы и языка ДО updateUserInfo, чтобы переключатели были доступны всем ролям
        this.themeManager.setupThemeToggle();
        this.i18n.setupLanguageToggle();

        this.updateUserInfo();
        this.navigationManager.applyRoleBasedVisibility();
    }

    async loadInitialData() {
        try {
            await Promise.all([
                this.dashboardManager.loadStats(),
                this.productsManager.loadProducts(),
                this.productsManager.loadCategories()
            ]);

            if (this.auth.isAdmin()) {
                await this.usersManager.loadUsers();
            }
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    updateUserInfo() {
        const userInfo = document.getElementById('userInfo');
        if (userInfo && this.auth.user) {
            // Сохраняем переключатели темы и языка (они должны быть доступны всем ролям)
            const themeToggle = document.getElementById('themeToggle');
            const languageToggle = document.getElementById('languageToggle');

            // Создаем контейнер для информации о пользователе
            const userInfoContent = document.createElement('div');
            userInfoContent.style.display = 'flex';
            userInfoContent.style.alignItems = 'center';
            userInfoContent.style.gap = '10px';
            userInfoContent.innerHTML = `
                <span>${this.auth.user.full_name}</span>
                <span class="user-role">${this.utils.getRoleName(this.auth.user.role)}</span>
                <button onclick="warehouseApp.auth.logout()" class="logout-btn" data-i18n="app.logout">Выйти</button>
            `;

            // Очищаем userInfo, но сохраняем переключатели
            userInfo.innerHTML = '';

            // Добавляем переключатель языка ПЕРВЫМ (слева)
            if (languageToggle) {
                userInfo.appendChild(languageToggle);
            } else {
                // Если переключатель еще не создан, создаем его
                this.i18n.setupLanguageToggle();
            }

            // Добавляем информацию о пользователе
            userInfo.appendChild(userInfoContent);

            // Добавляем переключатель темы ПОСЛЕ роли (справа от роли)
            if (themeToggle) {
                userInfo.appendChild(themeToggle);
            } else {
                // Если переключатель еще не создан, создаем его
                this.themeManager.setupThemeToggle();
            }

            // Обновляем переводы
            this.i18n.translatePage();
        }
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('navTabs').addEventListener('click', (e) => {
            if (e.target.classList.contains('nav-tab')) {
                const section = e.target.dataset.section;
                this.showSection(section);
            }
        });

        // Search
        if (document.getElementById('searchInput')) {
            document.getElementById('searchInput').addEventListener('input', (e) => {
                this.productsManager.searchProducts(e.target.value);
            });
        }

        // Делегирование событий для форм операций (на случай, если обработчики не привязываются)
        document.addEventListener('submit', async (e) => {
            if (e.target.id === 'incomingForm') {
                e.preventDefault();
                e.stopPropagation();
                console.log('Incoming form submitted via event delegation');
                const result = await this.operationsManager.addIncomingOperation();
                if (result) {
                    await this.loadProducts();
                    await this.loadStats();
                }
            } else if (e.target.id === 'outgoingForm') {
                e.preventDefault();
                e.stopPropagation();
                console.log('Outgoing form submitted via event delegation');
                const result = await this.operationsManager.addOutgoingOperation();
                if (result) {
                    await this.loadProducts();
                    await this.loadStats();
                }
            }
        });
    }

    showSection(sectionName) {
        if (!this.navigationManager.canAccessSection(sectionName)) {
            this.utils.showMessage('У вас нет доступа к этому разделу', 'error');
            return;
        }

        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Remove active class from all tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });

        // Show selected section
        document.getElementById(sectionName).classList.add('active');

        // Activate corresponding tab
        const tab = document.querySelector(`[data-section="${sectionName}"]`);
        if (tab) {
            tab.classList.add('active');
        }

        this.currentSection = sectionName;

        // Load section-specific data
        switch (sectionName) {
            case 'products':
                this.productsManager.renderProducts();
                break;
            case 'operations':
                this.operationsManager.renderOperationForms();
                break;
            case 'reports':
                if (this.auth.isManager() || this.auth.isAdmin()) {
                    this.reportsManager.loadReports();
                }
                break;
            case 'low-stock':
                this.dashboardManager.loadLowStock();
                break;
            case 'users':
                if (this.auth.isAdmin()) {
                    this.usersManager.loadUsers();
                }
                break;
        }
    }

    // Делегирование методов для обратной совместимости
    async loadStats() {
        return await this.dashboardManager.loadStats();
    }

    async loadProducts() {
        return await this.productsManager.loadProducts();
    }

    async loadCategories() {
        return await this.productsManager.loadCategories();
    }

    async loadUsers() {
        return await this.usersManager.loadUsers();
    }

    renderProducts() {
        this.productsManager.renderProducts();
    }

    renderCategories() {
        this.productsManager.renderCategories();
    }

    renderUsers() {
        this.usersManager.renderUsers();
    }

    async addProduct() {
        const result = await this.productsManager.addProduct();
        if (result) {
            await this.loadProducts();
            await this.loadStats();
        }
    }

    async addUser() {
        await this.usersManager.addUser();
    }

    async deleteUser(userId) {
        await this.usersManager.deleteUser(userId);
    }

    editUser(userId) {
        this.usersManager.editUser(userId);
    }

    closeEditModal() {
        this.usersManager.closeEditModal();
    }

    async updateUser() {
        await this.usersManager.updateUser();
    }

    async blockUser(userId) {
        await this.usersManager.blockUser(userId);
    }

    async unblockUser(userId) {
        await this.usersManager.unblockUser(userId);
    }

    renderOperationForms() {
        this.operationsManager.renderOperationForms();
    }

    async addIncomingOperation() {
        const result = await this.operationsManager.addIncomingOperation();
        if (result) {
            await this.loadProducts();
            await this.loadStats();
        }
    }

    async addOutgoingOperation() {
        const result = await this.operationsManager.addOutgoingOperation();
        if (result) {
            await this.loadProducts();
            await this.loadStats();
        }
    }

    async adjustQuantity() {
        const result = await this.operationsManager.adjustQuantity();
        if (result) {
            await this.loadProducts();
            await this.loadStats();
        }
    }

    async adjustStock(productId) {
        await this.operationsManager.adjustStock(productId);
    }

    async searchProducts(query) {
        await this.productsManager.searchProducts(query);
    }

    async loadLowStock() {
        await this.dashboardManager.loadLowStock();
    }

    async loadReports() {
        await this.reportsManager.loadReports();
    }

    async loadMovementReport() {
        await this.reportsManager.loadMovementReport();
    }

    updateDashboard() {
        this.dashboardManager.updateDashboard();
    }

    formatCurrency(amount) {
        return this.utils.formatCurrency(amount);
    }

    getRoleName(role) {
        return this.utils.getRoleName(role);
    }

    showMessage(message, type) {
        this.utils.showMessage(message, type);
    }

    async showProductHistory(productId) {
        try {
            const history = await this.api.fetchAPI(`/operations/product/${productId}`);
            this.showHistoryModal(productId, history);
        } catch (error) {
            console.error('Error loading product history:', error);
            const errorMsg = this.i18n ?
                this.i18n.t('products.historyError') || 'Ошибка при загрузке истории' :
                'Ошибка при загрузке истории товара';
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    showHistoryModal(productId, history) {
        // Создаем или получаем модальное окно
        let modal = document.getElementById('productHistoryModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'productHistoryModal';
            modal.className = 'modal';
            modal.style.cssText = 'display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; align-items: center; justify-content: center;';
            modal.innerHTML = `
                <div style="background: white; padding: 30px; border-radius: 12px; width: 90%; max-width: 900px; max-height: 90vh; overflow-y: auto;">
                    <h2 id="historyModalTitle" style="margin-top: 0;">История товара</h2>
                    <div id="historyModalContent"></div>
                    <div style="margin-top: 20px; text-align: right;">
                        <button onclick="warehouseApp.closeHistoryModal()" class="btn btn-primary" id="historyModalCloseBtn">Закрыть</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            // Закрытие по клику вне модального окна
            modal.addEventListener('click', (e) => {
                if (e.target.id === 'productHistoryModal') {
                    this.closeHistoryModal();
                }
            });
        }

        // Получаем информацию о товаре
        const product = this.productsManager.products.find(p => p.id === productId);
        const productName = product ? product.name : `ID: ${productId}`;
        const titleText = this.i18n ?
            `${this.i18n.t('products.history')}: ${productName}` :
            `История товара: ${productName}`;

        document.getElementById('historyModalTitle').textContent = titleText;

        // Обновляем текст кнопки закрытия
        const closeBtn = document.getElementById('historyModalCloseBtn');
        if (closeBtn) {
            closeBtn.textContent = this.i18n ? this.i18n.t('users.cancel') : 'Закрыть';
        }

        // Формируем таблицу истории
        const content = document.getElementById('historyModalContent');
        if (!history || history.length === 0) {
            const noDataText = this.i18n ?
                this.i18n.t('products.noHistory') || 'История операций отсутствует' :
                'История операций отсутствует';
            content.innerHTML = `<p style="text-align: center; padding: 20px;">${noDataText}</p>`;
        } else {
            const typeLabels = {
                'incoming': this.i18n ? this.i18n.t('operations.incoming') : 'Приход',
                'outgoing': this.i18n ? this.i18n.t('operations.outgoing') : 'Расход',
                'adjustment': this.i18n ? this.i18n.t('operations.adjust') : 'Корректировка'
            };

            const dateLabel = this.i18n ? (this.i18n.t('table.date') || 'Дата') : 'Дата';
            const typeLabel = this.i18n ? (this.i18n.t('table.type') || 'Тип') : 'Тип';
            const quantityLabel = this.i18n ? this.i18n.t('table.quantity') : 'Количество';
            const wasLabel = this.i18n ? (this.i18n.t('table.was') || 'Было') : 'Было';
            const becameLabel = this.i18n ? (this.i18n.t('table.became') || 'Стало') : 'Стало';
            const documentLabel = this.i18n ? (this.i18n.t('table.document') || 'Документ') : 'Документ';
            const performedByLabel = this.i18n ? (this.i18n.t('table.performedBy') || 'Выполнил') : 'Выполнил';

            content.innerHTML = `
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: var(--accent-lighter);">
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid var(--accent-light);">${dateLabel}</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid var(--accent-light);">${typeLabel}</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid var(--accent-light);">${quantityLabel}</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid var(--accent-light);">${wasLabel}</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid var(--accent-light);">${becameLabel}</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid var(--accent-light);">${documentLabel}</th>
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid var(--accent-light);">${performedByLabel}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${history.map(op => {
                const date = new Date(op.performed_at).toLocaleString(this.i18n && this.i18n.currentLang === 'en' ? 'en-US' : 'ru-RU');
                const typeLabel = typeLabels[op.type] || op.type;
                const typeColor = op.type === 'incoming' ? '#27ae60' : op.type === 'outgoing' ? '#e74c3c' : '#f39c12';

                return `
                                <tr style="border-bottom: 1px solid var(--accent-light);">
                                    <td style="padding: 10px;">${date}</td>
                                    <td style="padding: 10px;">
                                        <span style="color: ${typeColor}; font-weight: bold;">${typeLabel}</span>
                                    </td>
                                    <td style="padding: 10px;">${op.quantity}</td>
                                    <td style="padding: 10px;">${op.previous_quantity !== null ? op.previous_quantity : '-'}</td>
                                    <td style="padding: 10px;">${op.new_quantity !== null ? op.new_quantity : '-'}</td>
                                    <td style="padding: 10px;">${op.reference || '-'}</td>
                                    <td style="padding: 10px;">${op.performed_by_name || '-'}</td>
                                </tr>
                            `;
            }).join('')}
                    </tbody>
                </table>
            `;
        }

        modal.style.display = 'flex';
    }

    closeHistoryModal() {
        const modal = document.getElementById('productHistoryModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }

    createReplenishmentOrder(productId, quantity) {
        // TODO: Implement replenishment order creation
        this.utils.showMessage('Создание заказа на пополнение будет реализовано в будущем', 'info');
    }
}
