class WarehouseApp {
    constructor() {
        this.auth = new Auth();
        this.currentSection = 'dashboard';
        this.products = [];
        this.categories = [];
        this.users = [];
        this.stats = {};
        this.init();
    }

    async init() {
        if (!this.auth.isAuthenticated()) {
            window.location.href = '/login';
            return;
        }

        await this.loadInitialData();
        this.setupNavigation();
        this.setupEventListeners();
        this.showSection('dashboard');
        this.updateUserInfo();
        this.applyRoleBasedVisibility();
    }

    async fetchAPI(endpoint, options = {}) {
        try {
            const response = await fetch(`/api${endpoint}`, {
                headers: this.auth.getAuthHeaders(),
                ...options
            });

            if (response.status === 401) {
                this.auth.logout();
                return;
            }

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            this.showMessage('Ошибка при загрузке данных', 'error');
        }
    }

    async loadInitialData() {
        try {
            await Promise.all([
                this.loadStats(),
                this.loadProducts(),
                this.loadCategories()
            ]);

            if (this.auth.isAdmin()) {
                await this.loadUsers();
            }
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    async loadStats() {
        this.stats = await this.fetchAPI('/warehouse/stats') || {};
        this.updateDashboard();
    }

    async loadProducts() {
        this.products = await this.fetchAPI('/products') || [];
        this.renderProducts();
    }

    async loadCategories() {
        this.categories = await this.fetchAPI('/categories') || [];
        this.renderCategories();
    }

    async loadUsers() {
        if (this.auth.isAdmin()) {
            try {
                this.users = await this.fetchAPI('/users') || [];
                this.renderUsers();
            } catch (error) {
                console.error('Error loading users:', error);
                this.showMessage('Ошибка при загрузке пользователей', 'error');
            }
        }
    }

    updateUserInfo() {
        const userInfo = document.getElementById('userInfo');
        if (userInfo && this.auth.user) {
            userInfo.innerHTML = `
                <span>${this.auth.user.full_name}</span>
                <span class="user-role">${this.getRoleName(this.auth.user.role)}</span>
                <button onclick="warehouseApp.auth.logout()" class="logout-btn">Выйти</button>
            `;
        }
    }

    getRoleName(role) {
        const roles = {
            'admin': 'Администратор',
            'manager': 'Менеджер',
            'worker': 'Работник'
        };
        return roles[role] || role;
    }

    setupNavigation() {
        const navTabs = document.getElementById('navTabs');
        const role = this.auth.user.role;

        let tabs = [];

        switch (role) {
            case 'admin':
                tabs = [
                    { id: 'dashboard', name: 'Дашборд' },
                    { id: 'users', name: 'Пользователи' }
                ];
                break;
            case 'manager':
                tabs = [
                    { id: 'dashboard', name: 'Дашборд' },
                    { id: 'products', name: 'Товары' },
                    { id: 'operations', name: 'Операции' },
                    { id: 'low-stock', name: 'Низкий запас' },
                    { id: 'reports', name: 'Отчеты' }
                ];
                break;
            case 'worker':
                tabs = [
                    { id: 'dashboard', name: 'Дашборд' },
                    { id: 'products', name: 'Товары' },
                    { id: 'operations', name: 'Операции' },
                    { id: 'low-stock', name: 'Низкий запас' }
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
                    { text: '👥 Управление пользователями', section: 'users', class: 'btn-primary' }
                ];
                break;
            case 'manager':
                actions = [
                    { text: 'Зарегистрировать приход', section: 'operations', class: 'btn-primary' },
                    { text: 'Зарегистрировать расход', section: 'operations', class: 'btn-success' },
                    { text: 'Добавить новый товар', section: 'products', class: 'btn-warning' }
                ];
                break;
            case 'worker':
                actions = [
                    { text: 'Зарегистрировать приход', section: 'operations', class: 'btn-primary' },
                    { text: 'Зарегистрировать расход', section: 'operations', class: 'btn-success' }
                ];
                break;
        }

        quickActions.innerHTML = actions.map(action =>
            `<button class="btn ${action.class}" onclick="warehouseApp.showSection('${action.section}')">${action.text}</button>`
        ).join('');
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
                this.searchProducts(e.target.value);
            });
        }
    }

    applyRoleBasedVisibility() {
        const role = this.auth.user.role;

        // Скрываем все элементы управления
        const elementsToControl = [
            'addProductForm', 'addUserForm', 'usersList', 'usersMessage',
            'incomingOperations', 'outgoingOperations', 'adjustOperations', 'adminOperationsMessage',
            'movementReport', 'turnoverReport', 'replenishmentReport', 'reportsMessage',
            'productsActionsHeader', 'lowStockActionsHeader'
        ];

        elementsToControl.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'none';
        });

        // Показываем элементы в зависимости от роли
        switch (role) {
            case 'admin':
                document.getElementById('addUserForm').style.display = 'block';
                document.getElementById('usersList').style.display = 'block';
                document.getElementById('adminOperationsMessage').style.display = 'block';
                document.getElementById('reportsMessage').style.display = 'block';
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
                document.getElementById('lowStockActionsHeader').style.display = 'table-cell';
                break;

            case 'worker':
                document.getElementById('incomingOperations').style.display = 'block';
                document.getElementById('outgoingOperations').style.display = 'block';
                document.getElementById('usersMessage').style.display = 'block';
                document.getElementById('reportsMessage').style.display = 'block';
                break;
        }
    }

    showSection(sectionName) {
        if (!this.canAccessSection(sectionName)) {
            this.showMessage('У вас нет доступа к этому разделу', 'error');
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
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        this.currentSection = sectionName;

        // Load section-specific data
        switch (sectionName) {
            case 'products':
                this.renderProducts();
                break;
            case 'operations':
                this.renderOperationForms();
                break;
            case 'reports':
                if (this.auth.isManager()) {
                    this.loadReports();
                }
                break;
            case 'low-stock':
                this.loadLowStock();
                break;
            case 'users':
                if (this.auth.isAdmin()) {
                    this.loadUsers();
                }
                break;
        }
    }

    canAccessSection(sectionName) {
        const role = this.auth.user.role;

        switch (sectionName) {
            case 'users':
                return role === 'admin';
            case 'reports':
                return role === 'manager';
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

    updateDashboard() {
        document.getElementById('totalProducts').textContent = this.stats.totalProducts || 0;
        document.getElementById('totalItems').textContent = this.stats.totalItems || 0;
        document.getElementById('lowStockCount').textContent = this.stats.lowStockCount || 0;
        document.getElementById('totalValue').textContent = this.formatCurrency(this.stats.totalValue || 0);
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB'
        }).format(amount);
    }

    renderCategories() {
        const categorySelect = document.getElementById('category_id');
        if (categorySelect) {
            categorySelect.innerHTML = '<option value="">Выберите категорию</option>' +
                this.categories.map(category =>
                    `<option value="${category.id}">${category.name}</option>`
                ).join('');
        }
    }

    renderProducts() {
        const tbody = document.getElementById('productsTable');
        if (!tbody) return;

        tbody.innerHTML = this.products.map(product => `
            <tr>
                <td>${product.name}</td>
                <td>${product.sku}</td>
                <td>${product.category_name || 'Без категории'}</td>
                <td>${product.quantity} ${product.unit}</td>
                <td>${this.formatCurrency(product.price)}</td>
                <td>
                    <span class="status-badge ${this.getStockStatus(product)}">
                        ${this.getStockStatusText(product)}
                    </span>
                </td>
                <td>${product.location || '-'}</td>
                <td>
                    ${this.auth.isManager() ? `
                        <button onclick="warehouseApp.adjustStock(${product.id})" class="btn btn-warning">Корректировка</button>
                    ` : ''}
                </td>
            </tr>
        `).join('');
    }

    getStockStatus(product) {
        if (product.quantity === 0) return 'status-out';
        if (product.quantity <= product.min_quantity) return 'status-low';
        return 'status-normal';
    }

    getStockStatusText(product) {
        if (product.quantity === 0) return 'Нет в наличии';
        if (product.quantity <= product.min_quantity) return 'Мало';
        return 'В наличии';
    }

    async addProduct() {
        if (!this.auth.isManager()) {
            this.showMessage('У вас нет прав для добавления товаров', 'error');
            return;
        }

        const formData = new FormData(document.getElementById('productForm'));
        const product = {
            name: formData.get('name'),
            description: formData.get('description'),
            sku: formData.get('sku'),
            category_id: formData.get('category_id') || null,
            price: parseFloat(formData.get('price')),
            cost: parseFloat(formData.get('cost')),
            quantity: parseInt(formData.get('quantity')),
            min_quantity: parseInt(formData.get('min_quantity')),
            max_quantity: parseInt(formData.get('max_quantity')),
            unit: formData.get('unit'),
            location: formData.get('location'),
            supplier: formData.get('supplier')
        };

        try {
            await this.fetchAPI('/products', {
                method: 'POST',
                body: JSON.stringify(product)
            });

            this.showMessage('Продукт успешно добавлен', 'success');
            document.getElementById('productForm').reset();
            await this.loadProducts();
            await this.loadStats();
        } catch (error) {
            this.showMessage('Ошибка при добавлении продукта', 'error');
        }
    }

    async addUser() {
        if (!this.auth.isAdmin()) {
            this.showMessage('У вас нет прав для управления пользователями', 'error');
            return;
        }

        const formData = new FormData(document.getElementById('userForm'));
        const user = {
            username: formData.get('username'),
            email: formData.get('email'),
            role: formData.get('role'),
            full_name: formData.get('full_name'),
            password: formData.get('password')
        };

        console.log('Adding user:', user);

        if (!user.username || !user.email || !user.role || !user.full_name || !user.password) {
            this.showMessage('Все поля обязательны для заполнения', 'error');
            return;
        }

        if (user.password.length < 6) {
            this.showMessage('Пароль должен содержать минимум 6 символов', 'error');
            return;
        }

        try {
            const response = await this.fetchAPI('/users', {
                method: 'POST',
                body: JSON.stringify(user)
            });

            console.log('Add user response:', response);

            if (response && response.message) {
                this.showMessage(response.message, 'success');
                document.getElementById('userForm').reset();
                await this.loadUsers(); // Перезагружаем список пользователей
            } else if (response && response.error) {
                this.showMessage(response.error, 'error');
            } else {
                this.showMessage('Неизвестная ошибка при добавлении пользователя', 'error');
            }
        } catch (error) {
            console.error('Error adding user:', error);
            this.showMessage('Ошибка при добавлении пользователя: ' + error.message, 'error');
        }
    }

    renderUsers() {
        const tbody = document.getElementById('usersTable');
        if (!tbody) return;

        if (this.users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Пользователи не найдены</td></tr>';
            return;
        }

        tbody.innerHTML = this.users.map(user => `
            <tr>
                <td>${user.username}</td>
                <td>${user.email}</td>
                <td>${user.full_name}</td>
                <td>${this.getRoleName(user.role)}</td>
                <td>
                    <span class="status-badge ${user.is_active ? 'status-normal' : 'status-out'}">
                        ${user.is_active ? 'Активен' : 'Неактивен'}
                    </span>
                </td>
                <td>${new Date(user.created_at).toLocaleDateString('ru-RU')}</td>
                <td>
                    <div class="action-buttons-horizontal">
                        <button onclick="warehouseApp.editUser(${user.id})" class="btn btn-primary">✏️ Редактировать</button>
                        <button onclick="warehouseApp.deleteUser(${user.id})" class="btn btn-danger">🗑️ Удалить</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    async deleteUser(userId) {
        if (!this.auth.isAdmin()) {
            this.showMessage('У вас нет прав для удаления пользователей', 'error');
            return;
        }

        const user = this.users.find(u => u.id === userId);
        if (!user) {
            this.showMessage('Пользователь не найден', 'error');
            return;
        }

        if (userId === this.auth.user.id) {
            this.showMessage('Нельзя удалить собственный аккаунт', 'error');
            return;
        }

        if (!confirm(`Вы уверены, что хотите удалить пользователя "${user.username}"?`)) {
            return;
        }

        try {
            const response = await this.fetchAPI(`/users/${userId}`, {
                method: 'DELETE'
            });

            if (response && response.message) {
                this.showMessage(response.message, 'success');
                await this.loadUsers();
            } else if (response && response.error) {
                this.showMessage(response.error, 'error');
            } else {
                this.showMessage('Неизвестная ошибка при удалении пользователя', 'error');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            this.showMessage('Ошибка при удалении пользователя: ' + error.message, 'error');
        }
    }

    renderOperationForms() {
        this.renderProductSelects();
    }

    renderProductSelects() {
        const selects = ['incoming_product', 'outgoing_product', 'adjust_product'];
        selects.forEach(selectId => {
            const select = document.getElementById(selectId);
            if (select) {
                select.innerHTML = '<option value="">Выберите продукт</option>' +
                    this.products.map(product =>
                        `<option value="${product.id}">${product.name} (${product.sku}) - ${product.quantity} ${product.unit}</option>`
                    ).join('');
            }
        });
    }

    async addIncomingOperation() {
        if (!this.auth.canPerformOperations()) {
            this.showMessage('У вас нет прав для выполнения операций', 'error');
            return;
        }

        const formData = new FormData(document.getElementById('incomingForm'));
        const operation = {
            product_id: parseInt(formData.get('product_id')),
            quantity: parseInt(formData.get('quantity')),
            reference: formData.get('reference'),
            notes: formData.get('notes')
        };

        try {
            await this.fetchAPI('/warehouse/incoming', {
                method: 'POST',
                body: JSON.stringify(operation)
            });

            this.showMessage('Приход успешно зарегистрирован', 'success');
            document.getElementById('incomingForm').reset();
            await this.loadProducts();
            await this.loadStats();
        } catch (error) {
            this.showMessage('Ошибка при регистрации прихода', 'error');
        }
    }

    async addOutgoingOperation() {
        if (!this.auth.canPerformOperations()) {
            this.showMessage('У вас нет прав для выполнения операций', 'error');
            return;
        }

        const formData = new FormData(document.getElementById('outgoingForm'));
        const operation = {
            product_id: parseInt(formData.get('product_id')),
            quantity: parseInt(formData.get('quantity')),
            reference: formData.get('reference'),
            notes: formData.get('notes')
        };

        try {
            await this.fetchAPI('/warehouse/outgoing', {
                method: 'POST',
                body: JSON.stringify(operation)
            });

            this.showMessage('Расход успешно зарегистрирован', 'success');
            document.getElementById('outgoingForm').reset();
            await this.loadProducts();
            await this.loadStats();
        } catch (error) {
            this.showMessage(error.message || 'Ошибка при регистрации расхода', 'error');
        }
    }

    async adjustQuantity() {
        if (!this.auth.isManager()) {
            this.showMessage('У вас нет прав для корректировки количества', 'error');
            return;
        }

        const formData = new FormData(document.getElementById('adjustForm'));
        const adjustment = {
            product_id: parseInt(formData.get('product_id')),
            new_quantity: parseInt(formData.get('new_quantity')),
            reason: formData.get('reason')
        };

        try {
            await this.fetchAPI('/warehouse/adjust', {
                method: 'POST',
                body: JSON.stringify(adjustment)
            });

            this.showMessage('Количество успешно скорректировано', 'success');
            document.getElementById('adjustForm').reset();
            await this.loadProducts();
            await this.loadStats();
        } catch (error) {
            this.showMessage('Ошибка при корректировке', 'error');
        }
    }

    async searchProducts(query) {
        if (query.length < 2) {
            this.renderProducts();
            return;
        }

        const results = await this.fetchAPI(`/warehouse/search?q=${encodeURIComponent(query)}`);
        this.renderSearchResults(results);
    }

    renderSearchResults(products) {
        const tbody = document.getElementById('productsTable');
        if (!tbody) return;

        tbody.innerHTML = products.map(product => `
            <tr>
                <td>${product.name}</td>
                <td>${product.sku}</td>
                <td>${product.category_name}</td>
                <td>${product.quantity} ${product.unit}</td>
                <td>${this.formatCurrency(product.price)}</td>
                <td>
                    <span class="status-badge ${this.getStockStatus(product)}">
                        ${this.getStockStatusText(product)}
                    </span>
                </td>
                <td>${product.location}</td>
                <td>
                    <button onclick="warehouseApp.showProductHistory(${product.id})" class="btn btn-primary">История</button>
                </td>
            </tr>
        `).join('');
    }


    async adjustStock(productId) {
        const product = this.products.find(p => p.id === productId);
        const newQuantity = prompt(`Текущее количество: ${product.quantity}\nВведите новое количество:`, product.quantity);

        if (newQuantity === null || newQuantity === '') return;

        const reason = prompt('Укажите причину корректировки:');
        if (reason === null) return;

        try {
            const result = await this.fetchAPI('/warehouse/adjust', {
                method: 'POST',
                body: JSON.stringify({
                    product_id: productId,
                    new_quantity: parseInt(newQuantity),
                    reason: reason
                })
            });

            if (result && result.success) {
                this.showMessage(`Количество успешно изменено: ${result.previousQuantity} → ${result.newQuantity}`, 'success');
                await this.loadProducts();
                await this.loadStats();
                this.renderProducts();
            }
        } catch (error) {
            this.showMessage('Ошибка при корректировке: ' + error.message, 'error');
        }
    }


    async loadLowStock() {
        const products = await this.fetchAPI('/warehouse/low-stock');
        this.renderLowStock(products);
    }

    renderLowStock(products) {
        const tbody = document.getElementById('lowStockTable');
        if (!tbody) return;

        tbody.innerHTML = products.map(product => `
            <tr>
                <td>${product.name}</td>
                <td>${product.sku}</td>
                <td>${product.category_name}</td>
                <td>${product.quantity} / ${product.min_quantity}</td>
                <td>${product.max_quantity}</td>
                <td>${this.formatCurrency(product.cost)}</td>
                <td>${product.supplier || '-'}</td>
                <td>
                    ${this.auth.isManager() ? `
                        <button onclick="warehouseApp.showProductHistory(${product.id})" class="btn btn-primary">История</button>
                        <button onclick="warehouseApp.adjustStock(${product.id})" class="btn btn-warning">Корректировка</button>
                    ` : `
                        <button onclick="warehouseApp.showProductHistory(${product.id})" class="btn btn-primary">История</button>
                    `}
                </td>
            </tr>
        `).join('');
    }

    async loadReports() {
        await this.loadMovementReport();
        await this.loadTurnoverReport();
        await this.loadReplenishmentOrders();
    }

    async loadMovementReport() {
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);

        const report = await this.fetchAPI(
            `/warehouse/report/movements?start_date=${startDate.toISOString().split('T')[0]}&end_date=${new Date().toISOString().split('T')[0]}`
        );

        this.renderMovementReport(report);
    }

    renderMovementReport(report) {
        const tbody = document.getElementById('movementReportTable');
        if (!tbody) return;

        tbody.innerHTML = report.map(item => `
            <tr>
                <td>${item.product_name}</td>
                <td>${item.sku}</td>
                <td>${item.category_name}</td>
                <td>${item.total_incoming}</td>
                <td>${item.total_outgoing}</td>
                <td>${item.total_operations}</td>
            </tr>
        `).join('');
    }

    async loadTurnoverReport() {
        const analysis = await this.fetchAPI('/warehouse/report/turnover');
        this.renderTurnoverReport(analysis);
    }

    renderTurnoverReport(analysis) {
        const tbody = document.getElementById('turnoverReportTable');
        if (!tbody) return;

        tbody.innerHTML = analysis.map(item => `
            <tr>
                <td>${item.name}</td>
                <td>${item.sku}</td>
                <td>${item.category_name}</td>
                <td>${item.quantity}</td>
                <td>${item.total_sold || 0}</td>
                <td>${this.formatCurrency(item.turnover_value || 0)}</td>
                <td>${item.operation_count}</td>
            </tr>
        `).join('');
    }

    async loadReplenishmentOrders() {
        const orders = await this.fetchAPI('/warehouse/replenishment-orders');
        this.renderReplenishmentOrders(orders);
    }

    renderReplenishmentOrders(orders) {
        const tbody = document.getElementById('replenishmentTable');
        if (!tbody) return;

        tbody.innerHTML = orders.map(order => `
            <tr>
                <td>${order.product_name}</td>
                <td>${order.sku}</td>
                <td>${order.current_quantity} / ${order.min_quantity}</td>
                <td>${order.required_quantity}</td>
                <td>${order.supplier || 'Не указан'}</td>
                <td>
                    <button onclick="warehouseApp.createReplenishmentOrder(${order.product_id}, ${order.required_quantity})" 
                            class="btn btn-success">Создать заказ</button>
                </td>
            </tr>
        `).join('');
    }

    showMessage(message, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;
        messageDiv.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 1000; padding: 15px 20px; border-radius: 8px; font-weight: 600;';

        document.body.appendChild(messageDiv);

        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }

    editUser(userId) {
        if (!this.auth.isAdmin()) {
            this.showMessage('У вас нет прав для редактирования пользователей', 'error');
            return;
        }

        const user = this.users.find(u => u.id === userId);
        if (!user) {
            this.showMessage('Пользователь не найден', 'error');
            return;
        }

        document.getElementById('edit_user_id').value = user.id;
        document.getElementById('edit_username').value = user.username;
        document.getElementById('edit_email').value = user.email;
        document.getElementById('edit_full_name').value = user.full_name;
        document.getElementById('edit_role').value = user.role;
        document.getElementById('edit_is_active').value = user.is_active ? 'true' : 'false';

        document.getElementById('editUserModal').style.display = 'flex';
    }

    closeEditModal() {
        document.getElementById('editUserModal').style.display = 'none';
        document.getElementById('editUserForm').reset();
    }

    async updateUser() {
        if (!this.auth.isAdmin()) {
            this.showMessage('У вас нет прав для редактирования пользователей', 'error');
            return;
        }

        const formData = new FormData(document.getElementById('editUserForm'));
        const user = {
            id: parseInt(formData.get('id')),
            username: formData.get('username'),
            email: formData.get('email'),
            role: formData.get('role'),
            full_name: formData.get('full_name'),
            is_active: formData.get('is_active') === 'true'
        };

        console.log('Updating user:', user);

        if (!user.username || !user.email || !user.role || !user.full_name) {
            this.showMessage('Все поля обязательны для заполнения', 'error');
            return;
        }

        try {
            const response = await this.fetchAPI(`/users/${user.id}`, {
                method: 'PUT',
                body: JSON.stringify(user)
            });

            console.log('Update user response:', response);

            if (response && response.message) {
                this.showMessage(response.message, 'success');
                this.closeEditModal();
                await this.loadUsers(); // Перезагружаем список пользователей
            } else if (response && response.error) {
                this.showMessage(response.error, 'error');
            } else {
                this.showMessage('Неизвестная ошибка при обновлении пользователя', 'error');
            }
        } catch (error) {
            console.error('Error updating user:', error);
            this.showMessage('Ошибка при обновлении пользователя: ' + error.message, 'error');
        }
    }

    renderUsers() {
        const tbody = document.getElementById('usersTable');
        if (!tbody) return;

        if (this.users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Пользователи не найдены</td></tr>';
            return;
        }

        tbody.innerHTML = this.users.map(user => `
        <tr>
            <td>${user.username}</td>
            <td>${user.email}</td>
            <td>${user.full_name}</td>
            <td>${this.getRoleName(user.role)}</td>
            <td>
                <span class="status-badge ${user.is_active ? 'status-normal' : 'status-out'}">
                    ${user.is_active ? 'Активен' : 'Неактивен'}
                </span>
            </td>
            <td>${new Date(user.created_at).toLocaleDateString('ru-RU')}</td>
            <td>
                <div class="actions-cell">
        <button onclick="warehouseApp.editUser(${user.id})" class="btn btn-warning">Редактировать</button>
        <button onclick="warehouseApp.deleteUser(${user.id})" class="btn btn-danger">Удалить</button>
    </div>
            </td>
        </tr>
    `).join('');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.warehouseApp = new WarehouseApp();
});