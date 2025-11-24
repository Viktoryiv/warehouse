/**
 * Navigation Module - навигация и управление разделами
 */
class NavigationManager {
    constructor(auth, utils, i18n) {
        this.auth = auth;
        this.utils = utils;
        this.i18n = i18n;
    }

    setupNavigation() {
        const navTabs = document.getElementById('navTabs');
        const role = this.auth.user.role;

        let tabs = [];

        switch (role) {
            case 'admin':
                tabs = [
                    { id: 'dashboard', name: this.i18n.t('nav.dashboard') },
                    { id: 'users', name: this.i18n.t('nav.users') },
                    { id: 'reports', name: this.i18n.t('nav.reports') }
                ];
                break;
            case 'manager':
                tabs = [
                    { id: 'dashboard', name: this.i18n.t('nav.dashboard') },
                    { id: 'products', name: this.i18n.t('nav.products') },
                    { id: 'operations', name: this.i18n.t('nav.operations') },
                    { id: 'low-stock', name: this.i18n.t('nav.lowStock') },
                    { id: 'reports', name: this.i18n.t('nav.reports') }
                ];
                break;
            case 'worker':
                tabs = [
                    { id: 'dashboard', name: this.i18n.t('nav.dashboard') },
                    { id: 'products', name: this.i18n.t('nav.products') },
                    { id: 'operations', name: this.i18n.t('nav.operations') },
                    { id: 'low-stock', name: this.i18n.t('nav.lowStock') }
                ];
                break;
        }

        navTabs.innerHTML = tabs.map(tab =>
            `<button class="nav-tab ${tab.id === 'dashboard' ? 'active' : ''}" data-section="${tab.id}">${tab.name}</button>`
        ).join('');

        this.setupQuickActions();
    }

    setupQuickActions() {
        const quickActions = document.getElementById('quickActions');
        const role = this.auth.user.role;

        let actions = [];

        switch (role) {
            case 'admin':
                actions = [
                    { text: `👥 ${this.i18n.t('nav.users')}`, section: 'users', class: 'btn-primary' }
                ];
                break;
            case 'manager':
                actions = [
                    { text: this.i18n.t('operations.registerIncoming'), section: 'operations', class: 'btn-primary' },
                    { text: this.i18n.t('operations.registerOutgoing'), section: 'operations', class: 'btn-success' },
                    { text: this.i18n.t('products.add'), section: 'products', class: 'btn-warning' }
                ];
                break;
            case 'worker':
                actions = [
                    { text: this.i18n.t('operations.registerIncoming'), section: 'operations', class: 'btn-primary' },
                    { text: this.i18n.t('operations.registerOutgoing'), section: 'operations', class: 'btn-success' }
                ];
                break;
        }

        quickActions.innerHTML = actions.map(action =>
            `<button class="btn ${action.class}" onclick="warehouseApp.showSection('${action.section}')">${action.text}</button>`
        ).join('');
    }

    applyRoleBasedVisibility() {
        const role = this.auth.user.role;

        // Скрываем все элементы управления
        const elementsToControl = [
            'addProductForm', 'addUserForm', 'usersList', 'usersMessage',
            'incomingOperations', 'outgoingOperations', 'adjustOperations', 'adminOperationsMessage',
            'movementReport', 'turnoverReport', 'replenishmentReport', 'reportsMessage',
            'productsActionsHeader'
        ];

        elementsToControl.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'none';
        });

        // Заголовок колонки "Действия" в таблице низкого запаса всегда виден (для всех ролей есть кнопка "История")
        const lowStockActionsHeader = document.getElementById('lowStockActionsHeader');
        if (lowStockActionsHeader) {
            lowStockActionsHeader.style.display = 'table-cell';
        }

        // Показываем элементы в зависимости от роли
        switch (role) {
            case 'admin':
                document.getElementById('addUserForm').style.display = 'block';
                document.getElementById('usersList').style.display = 'block';
                document.getElementById('adminOperationsMessage').style.display = 'block';
                // Админ может смотреть отчеты
                document.getElementById('movementReport').style.display = 'block';
                document.getElementById('turnoverReport').style.display = 'block';
                document.getElementById('replenishmentReport').style.display = 'block';
                document.getElementById('usersReport').style.display = 'block';
                break;

            case 'manager':
                document.getElementById('addProductForm').style.display = 'block';
                document.getElementById('incomingOperations').style.display = 'block';
                document.getElementById('outgoingOperations').style.display = 'block';
                document.getElementById('adjustOperations').style.display = 'block';
                document.getElementById('movementReport').style.display = 'block';
                document.getElementById('turnoverReport').style.display = 'block';
                document.getElementById('replenishmentReport').style.display = 'block';
                document.getElementById('productsActionsHeader').style.display = 'table-cell';
                break;

            case 'worker':
                document.getElementById('incomingOperations').style.display = 'block';
                document.getElementById('outgoingOperations').style.display = 'block';
                document.getElementById('usersMessage').style.display = 'block';
                document.getElementById('reportsMessage').style.display = 'block';
                break;
        }
    }

    canAccessSection(sectionName) {
        const role = this.auth.user.role;

        switch (sectionName) {
            case 'users':
                return role === 'admin';
            case 'reports':
                return role === 'manager' || role === 'admin';
            case 'operations':
                return role === 'manager' || role === 'worker';
            case 'products':
            case 'low-stock':
            case 'dashboard':
                return true;
            default:
                return false;
        }
    }
}

