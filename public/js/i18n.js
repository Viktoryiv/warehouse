/**
 * i18n Manager - управление языками интерфейса
 */
class I18nManager {
    constructor() {
        this.currentLang = localStorage.getItem('warehouse_lang') || 'ru';
        this.translations = {
            ru: {
                // Общие
                'app.title': 'Система управления складом',
                'app.logout': 'Выйти',
                'theme.dark': 'Темная тема',
                'theme.light': 'Светлая тема',
                'lang.ru': 'Русский',
                'lang.en': 'English',
                
                // Навигация
                'nav.dashboard': 'Дашборд',
                'nav.products': 'Товары',
                'nav.operations': 'Операции',
                'nav.lowStock': 'Низкий запас',
                'nav.reports': 'Отчеты',
                'nav.users': 'Пользователи',
                
                // Дашборд
                'dashboard.title': 'Общая статистика',
                'dashboard.totalProducts': 'Всего товаров',
                'dashboard.totalItems': 'Общее количество',
                'dashboard.lowStock': 'Товары с низким запасом',
                'dashboard.totalValue': 'Общая стоимость',
                'dashboard.quickActions': 'Быстрые действия',
                
                // Товары
                'products.title': 'Управление товарами',
                'products.add': 'Добавить новый товар',
                'products.name': 'Название товара',
                'products.sku': 'SKU/Артикул',
                'products.category': 'Категория',
                'products.price': 'Цена продажи',
                'products.cost': 'Себестоимость',
                'products.quantity': 'Количество',
                'products.minQuantity': 'Минимальный запас',
                'products.maxQuantity': 'Максимальный запас',
                'products.unit': 'Единица измерения',
                'products.location': 'Место хранения',
                'products.supplier': 'Поставщик',
                'products.description': 'Описание',
                'products.addButton': 'Добавить товар',
                'products.clear': 'Очистить',
                'products.search': 'Поиск товаров по названию, SKU или описанию...',
                'products.status': 'Статус',
                'products.actions': 'Действия',
                'products.adjust': 'Корректировать',
                'products.history': 'История',
                
                // Операции
                'operations.title': 'Складские операции',
                'operations.incoming': 'Приход товара',
                'operations.outgoing': 'Расход товара',
                'operations.adjust': 'Корректировка количества',
                'operations.product': 'Товар',
                'operations.quantity': 'Количество',
                'operations.reference': 'Номер документа',
                'operations.notes': 'Примечания',
                'operations.reason': 'Причина корректировки',
                'operations.newQuantity': 'Новое количество',
                'operations.registerIncoming': 'Зарегистрировать приход',
                'operations.registerOutgoing': 'Зарегистрировать расход',
                'operations.applyAdjust': 'Применить корректировку',
                
                // Низкий запас
                'lowStock.title': 'Товары с низким запасом',
                'lowStock.currentMin': 'Текущий/Мин. запас',
                'lowStock.max': 'Макс. запас',
                'lowStock.none': 'Нет товаров с низким запасом',
                
                // Отчеты
                'reports.title': 'Отчеты и аналитика',
                'reports.movements': 'Отчет по движениям товаров',
                'reports.turnover': 'Анализ оборачиваемости товаров',
                'reports.replenishment': 'Автоматические заказы на пополнение',
                'reports.startDate': 'Начальная дата',
                'reports.endDate': 'Конечная дата',
                'reports.show': 'Показать отчет',
                'reports.incoming': 'Приход',
                'reports.outgoing': 'Расход',
                'reports.totalOperations': 'Всего операций',
                'reports.stock': 'Остаток',
                'reports.sold': 'Продано (30 дн.)',
                'reports.turnover': 'Оборот',
                'reports.operations': 'Операций',
                'reports.required': 'Требуется',
                'reports.createOrder': 'Создать заказ',
                'reports.accessDenied': 'Доступ к отчетам',
                'reports.managerOnly': 'Просмотр отчетов доступен только менеджерам.',
                'reports.usersStats': 'Статистика пользователей по ролям',
                'reports.totalUsers': 'Всего пользователей',
                'reports.usersActivity': 'Отчет по активности пользователей',
                'reports.totalOperations': 'Всего операций',
                'reports.firstOperation': 'Первая операция',
                'reports.lastOperation': 'Последняя операция',
                
                // Пользователи
                'users.title': 'Управление пользователями',
                'users.add': 'Добавить нового пользователя',
                'users.username': 'Логин',
                'users.email': 'Email',
                'users.fullName': 'ФИО',
                'users.role': 'Роль',
                'users.password': 'Пароль',
                'users.status': 'Статус',
                'users.created': 'Дата регистрации',
                'users.actions': 'Действия',
                'users.edit': 'Редактировать',
                'users.delete': 'Удалить',
                'users.addButton': 'Добавить пользователя',
                'users.active': 'Активен',
                'users.inactive': 'Неактивен',
                'users.save': 'Сохранить изменения',
                'users.cancel': 'Отмена',
                'users.editTitle': 'Редактировать пользователя',
                'users.notFound': 'Пользователи не найдены',
                'users.block': 'Заблокировать',
                'users.unblock': 'Разблокировать',
                'users.cannotBlockSelf': 'Нельзя заблокировать собственный аккаунт',
                'users.blockError': 'Ошибка при блокировке пользователя',
                'users.unblockError': 'Ошибка при разблокировке пользователя',
                
                // Роли
                'role.admin': 'Администратор',
                'role.manager': 'Менеджер',
                'role.worker': 'Работник',
                
                // Статусы
                'status.inStock': 'В наличии',
                'status.low': 'Мало',
                'status.out': 'Нет в наличии',
                
                // Сообщения
                'message.success': 'Успешно',
                'message.error': 'Ошибка',
                'message.info': 'Информация',
                
                // Дополнительные переводы
                'products.price': 'Цена продажи',
                'products.cost': 'Себестоимость',
                'products.quantity': 'Количество',
                'products.minQuantity': 'Минимальный запас',
                'products.maxQuantity': 'Максимальный запас',
                'products.unit': 'Единица измерения',
                'products.location': 'Место хранения',
                'products.supplier': 'Поставщик',
                'products.description': 'Описание',
                'products.selectCategory': 'Выберите категорию',
                'products.selectProduct': 'Выберите товар',
                'products.name': 'Название',
                'products.category': 'Категория',
                'products.priceHeader': 'Цена',
                'products.locationHeader': 'Место',
                'products.initialQuantity': 'Начальное количество',
                'products.documentPlaceholder': 'Накладная, заказ и т.д.',
                'products.noCategory': 'Без категории',
                'products.productAdded': 'Продукт успешно добавлен',
                'products.productAddError': 'Ошибка при добавлении продукта',
                'products.noRights': 'У вас нет прав для добавления товаров',
                'products.adjustButton': 'Корректировать',
                'products.historyButton': 'История',
                'products.history': 'История товара',
                'products.noHistory': 'История операций отсутствует',
                'products.historyError': 'Ошибка при загрузке истории',
                'products.noData': 'Нет данных для отображения',
                
                // Таблицы
                'table.name': 'Название',
                'table.sku': 'SKU',
                'table.category': 'Категория',
                'table.quantity': 'Количество',
                'table.price': 'Цена',
                'table.status': 'Статус',
                'table.location': 'Место',
                'table.actions': 'Действия',
                'table.product': 'Товар',
                'table.currentMin': 'Текущий/Мин. запас',
                'table.max': 'Макс. запас',
                'table.cost': 'Себестоимость',
                'table.supplier': 'Поставщик',
                'table.stock': 'Остаток',
                'table.sold': 'Продано (30 дн.)',
                'table.turnover': 'Оборот',
                'table.operations': 'Операций',
                'table.required': 'Требуется',
                
                // Операции - дополнительные
                'operations.title': 'Складские операции',
                'operations.incomingTitle': 'Приход товара',
                'operations.outgoingTitle': 'Расход товара',
                'operations.adjustTitle': 'Корректировка количества',
                'operations.productLabel': 'Товар',
                'operations.quantityLabel': 'Количество',
                'operations.referenceLabel': 'Номер документа',
                'operations.notesLabel': 'Примечания',
                'operations.reasonLabel': 'Причина корректировки',
                'operations.newQuantityLabel': 'Новое количество',
                
                // Низкий запас
                'lowStock.title': 'Товары с низким запасом',
                
                // Отчеты - заголовки таблиц
                'reports.product': 'Товар',
                'reports.exportCSV': 'CSV',
                'reports.exportExcel': 'Excel',
                'reports.exportPDF': 'PDF',
                'reports.chartTitle': 'Движение товаров (топ 10)',
                'reports.turnoverChartTitle': 'Оборачиваемость товаров (топ 10)',
                'reports.replenishmentChartTitle': 'Требуется пополнения',
                
                // Пользователи - дополнительные
                'users.name': 'Название',
                'users.createdAt': 'Дата регистрации',
                'users.noUsers': 'Пользователи не найдены',
                'users.loadError': 'Ошибка при загрузке пользователей',
                'users.noRights': 'У вас нет прав для управления пользователями',
                'users.allFieldsRequired': 'Все поля обязательны для заполнения',
                'users.passwordMinLength': 'Пароль должен содержать минимум 6 символов',
                'users.userNotFound': 'Пользователь не найден',
                'users.cannotDeleteSelf': 'Нельзя удалить собственный аккаунт',
                'users.deleteConfirm': 'Вы уверены, что хотите удалить пользователя',
                'users.unknownError': 'Неизвестная ошибка',
                'users.addError': 'Ошибка при добавлении пользователя',
                'users.deleteError': 'Ошибка при удалении пользователя',
                'users.updateError': 'Ошибка при обновлении пользователя',
                'users.editButton': 'Редактировать',
                'users.deleteButton': 'Удалить',
                
                // Операции - сообщения
                'operations.noRights': 'У вас нет прав для выполнения операций',
                'operations.formNotFound': 'Форма не найдена',
                'operations.selectProduct': 'Выберите товар',
                'operations.invalidQuantity': 'Введите корректное количество (больше 0)',
                'operations.incomingSuccess': 'Приход успешно зарегистрирован',
                'operations.outgoingSuccess': 'Расход успешно зарегистрирован',
                'operations.incomingError': 'Ошибка при регистрации прихода',
                'operations.outgoingError': 'Ошибка при регистрации расхода',
                'operations.insufficientStock': 'Недостаточно товара на складе. Доступно',
                'operations.noRightsAdjust': 'У вас нет прав для корректировки количества',
                'operations.fillFields': 'Заполните все поля корректно',
                'operations.productNotFound': 'Товар не найден',
                'operations.quantityNotChanged': 'Количество не изменилось',
                'operations.adjusting': 'Выполняется корректировка...',
                'operations.adjustSuccess': 'Количество успешно изменено',
                'operations.adjustError': 'Не удалось изменить количество',
                
                // Отчеты - сообщения
                'reports.loadError': 'Ошибка загрузки отчета по движениям',
                'reports.noData': 'Нет данных для отображения',
                'reports.unknownType': 'Неизвестный тип отчета',
                
                // Дашборд
                'dashboard.lowStockError': 'Ошибка при загрузке товаров с низким запасом',
                'dashboard.noLowStock': 'Нет товаров с низким запасом',
                'dashboard.historyButton': 'История',
                'dashboard.adjustButton': 'Корректировка',
                
                // Экспорт
                'export.success': 'Файл успешно экспортирован',
                'export.csvError': 'Ошибка при экспорте в CSV',
                'export.excelError': 'Ошибка при экспорте в Excel',
                'export.pdfError': 'Ошибка при экспорте в PDF',
                'export.tableNotFound': 'Таблица не найдена для экспорта',
                'export.unsupportedFormat': 'Неподдерживаемый формат экспорта',
                
                // Общие сообщения
                'common.confirm': 'Вы уверены?',
                'common.yes': 'Да',
                'common.no': 'Нет',
                'common.loading': 'Загрузка...',
                'common.error': 'Ошибка',
                'common.success': 'Успешно'
            },
            en: {
                // General
                'app.title': 'Warehouse Management System',
                'app.logout': 'Logout',
                'theme.dark': 'Dark theme',
                'theme.light': 'Light theme',
                'lang.ru': 'Русский',
                'lang.en': 'English',
                
                // Navigation
                'nav.dashboard': 'Dashboard',
                'nav.products': 'Products',
                'nav.operations': 'Operations',
                'nav.lowStock': 'Low Stock',
                'nav.reports': 'Reports',
                'nav.users': 'Users',
                
                // Dashboard
                'dashboard.title': 'General Statistics',
                'dashboard.totalProducts': 'Total Products',
                'dashboard.totalItems': 'Total Items',
                'dashboard.lowStock': 'Low Stock Items',
                'dashboard.totalValue': 'Total Value',
                'dashboard.quickActions': 'Quick Actions',
                
                // Products
                'products.title': 'Product Management',
                'products.add': 'Add New Product',
                'products.name': 'Product Name',
                'products.sku': 'SKU/Article',
                'products.category': 'Category',
                'products.price': 'Sale Price',
                'products.cost': 'Cost Price',
                'products.quantity': 'Quantity',
                'products.minQuantity': 'Min Stock',
                'products.maxQuantity': 'Max Stock',
                'products.unit': 'Unit',
                'products.location': 'Storage Location',
                'products.supplier': 'Supplier',
                'products.description': 'Description',
                'products.addButton': 'Add Product',
                'products.clear': 'Clear',
                'products.search': 'Search products by name, SKU or description...',
                'products.status': 'Status',
                'products.actions': 'Actions',
                'products.adjust': 'Adjust',
                'products.history': 'History',
                
                // Operations
                'operations.title': 'Warehouse Operations',
                'operations.incoming': 'Incoming',
                'operations.outgoing': 'Outgoing',
                'operations.adjust': 'Quantity Adjustment',
                'operations.product': 'Product',
                'operations.quantity': 'Quantity',
                'operations.reference': 'Document Number',
                'operations.notes': 'Notes',
                'operations.reason': 'Adjustment Reason',
                'operations.newQuantity': 'New Quantity',
                'operations.registerIncoming': 'Register Incoming',
                'operations.registerOutgoing': 'Register Outgoing',
                'operations.applyAdjust': 'Apply Adjustment',
                
                // Low Stock
                'lowStock.title': 'Low Stock Items',
                'lowStock.currentMin': 'Current/Min Stock',
                'lowStock.max': 'Max Stock',
                'lowStock.none': 'No low stock items',
                
                // Reports
                'reports.title': 'Reports and Analytics',
                'reports.movements': 'Product Movements Report',
                'reports.turnover': 'Product Turnover Analysis',
                'reports.replenishment': 'Automatic Replenishment Orders',
                'reports.startDate': 'Start Date',
                'reports.endDate': 'End Date',
                'reports.show': 'Show Report',
                'reports.incoming': 'Incoming',
                'reports.outgoing': 'Outgoing',
                'reports.totalOperations': 'Total Operations',
                'reports.stock': 'Stock',
                'reports.sold': 'Sold (30 days)',
                'reports.turnover': 'Turnover',
                'reports.operations': 'Operations',
                'reports.required': 'Required',
                'reports.createOrder': 'Create Order',
                'reports.accessDenied': 'Reports Access',
                'reports.managerOnly': 'Reports are available only to managers.',
                'reports.usersStats': 'User Statistics by Role',
                'reports.totalUsers': 'Total Users',
                
                // Users
                'users.title': 'User Management',
                'users.add': 'Add New User',
                'users.username': 'Username',
                'users.email': 'Email',
                'users.fullName': 'Full Name',
                'users.role': 'Role',
                'users.password': 'Password',
                'users.status': 'Status',
                'users.created': 'Registration Date',
                'users.actions': 'Actions',
                'users.edit': 'Edit',
                'users.delete': 'Delete',
                'users.addButton': 'Add User',
                'users.active': 'Active',
                'users.inactive': 'Inactive',
                'users.save': 'Save Changes',
                'users.cancel': 'Cancel',
                'users.editTitle': 'Edit User',
                'users.notFound': 'No users found',
                'users.block': 'Block',
                'users.unblock': 'Unblock',
                'users.cannotBlockSelf': 'Cannot block your own account',
                'users.blockError': 'Error blocking user',
                'users.unblockError': 'Error unblocking user',
                
                // Roles
                'role.admin': 'Administrator',
                'role.manager': 'Manager',
                'role.worker': 'Worker',
                
                // Statuses
                'status.inStock': 'In Stock',
                'status.low': 'Low',
                'status.out': 'Out of Stock',
                
                // Messages
                'message.success': 'Success',
                'message.error': 'Error',
                'message.info': 'Information',
                
                // Additional translations
                'products.price': 'Sale Price',
                'products.cost': 'Cost Price',
                'products.quantity': 'Quantity',
                'products.minQuantity': 'Min Stock',
                'products.maxQuantity': 'Max Stock',
                'products.unit': 'Unit',
                'products.location': 'Storage Location',
                'products.supplier': 'Supplier',
                'products.description': 'Description',
                'products.selectCategory': 'Select category',
                'products.selectProduct': 'Select product',
                'products.name': 'Name',
                'products.category': 'Category',
                'products.priceHeader': 'Price',
                'products.locationHeader': 'Location',
                'products.initialQuantity': 'Initial Quantity',
                'products.documentPlaceholder': 'Invoice, order, etc.',
                
                // Tables
                'table.name': 'Name',
                'table.sku': 'SKU',
                'table.category': 'Category',
                'table.quantity': 'Quantity',
                'table.price': 'Price',
                'table.status': 'Status',
                'table.location': 'Location',
                'table.actions': 'Actions',
                'table.product': 'Product',
                'table.currentMin': 'Current/Min Stock',
                'table.max': 'Max Stock',
                'table.cost': 'Cost',
                'table.supplier': 'Supplier',
                'table.stock': 'Stock',
                'table.sold': 'Sold (30 days)',
                'table.turnover': 'Turnover',
                'table.operations': 'Operations',
                'table.required': 'Required',
                'table.date': 'Date',
                'table.type': 'Type',
                'table.was': 'Was',
                'table.became': 'Became',
                'table.document': 'Document',
                'table.performedBy': 'Performed By',
                
                // Operations - additional
                'operations.title': 'Warehouse Operations',
                'operations.incomingTitle': 'Incoming',
                'operations.outgoingTitle': 'Outgoing',
                'operations.adjustTitle': 'Quantity Adjustment',
                'operations.productLabel': 'Product',
                'operations.quantityLabel': 'Quantity',
                'operations.referenceLabel': 'Document Number',
                'operations.notesLabel': 'Notes',
                'operations.reasonLabel': 'Adjustment Reason',
                'operations.newQuantityLabel': 'New Quantity',
                
                // Low Stock
                'lowStock.title': 'Low Stock Items',
                
                // Reports - table headers
                'reports.product': 'Product',
                'reports.exportCSV': 'CSV',
                'reports.exportExcel': 'Excel',
                'reports.exportPDF': 'PDF',
                'reports.chartTitle': 'Product Movements (top 10)',
                'reports.turnoverChartTitle': 'Product Turnover (top 10)',
                'reports.replenishmentChartTitle': 'Replenishment Required',
                
                // Users - additional
                'users.name': 'Name',
                'users.createdAt': 'Registration Date',
                'users.noUsers': 'No users found',
                'users.loadError': 'Error loading users',
                'users.noRights': 'You do not have permission to manage users',
                'users.allFieldsRequired': 'All fields are required',
                'users.passwordMinLength': 'Password must be at least 6 characters',
                'users.userNotFound': 'User not found',
                'users.cannotDeleteSelf': 'Cannot delete your own account',
                'users.deleteConfirm': 'Are you sure you want to delete user',
                'users.unknownError': 'Unknown error',
                'users.addError': 'Error adding user',
                'users.deleteError': 'Error deleting user',
                'users.updateError': 'Error updating user',
                'users.editButton': 'Edit',
                'users.deleteButton': 'Delete',
                
                // Operations - messages
                'operations.noRights': 'You do not have permission to perform operations',
                'operations.formNotFound': 'Form not found',
                'operations.selectProduct': 'Select product',
                'operations.invalidQuantity': 'Enter a valid quantity (greater than 0)',
                'operations.incomingSuccess': 'Incoming operation registered successfully',
                'operations.outgoingSuccess': 'Outgoing operation registered successfully',
                'operations.incomingError': 'Error registering incoming operation',
                'operations.outgoingError': 'Error registering outgoing operation',
                'operations.insufficientStock': 'Insufficient stock. Available',
                'operations.noRightsAdjust': 'You do not have permission to adjust quantity',
                'operations.fillFields': 'Fill all fields correctly',
                'operations.productNotFound': 'Product not found',
                'operations.quantityNotChanged': 'Quantity has not changed',
                'operations.adjusting': 'Adjusting quantity...',
                'operations.adjustSuccess': 'Quantity changed successfully',
                'operations.adjustError': 'Failed to change quantity',
                
                // Reports - messages
                'reports.loadError': 'Error loading movement report',
                'reports.noData': 'No data to display',
                'reports.unknownType': 'Unknown report type',
                
                // Dashboard
                'dashboard.lowStockError': 'Error loading low stock products',
                'dashboard.noLowStock': 'No low stock items',
                'dashboard.historyButton': 'History',
                'dashboard.adjustButton': 'Adjust',
                
                // Export
                'export.success': 'File exported successfully',
                'export.csvError': 'Error exporting to CSV',
                'export.excelError': 'Error exporting to Excel',
                'export.pdfError': 'Error exporting to PDF',
                'export.tableNotFound': 'Table not found for export',
                'export.unsupportedFormat': 'Unsupported export format',
                
                // Common messages
                'common.confirm': 'Are you sure?',
                'common.yes': 'Yes',
                'common.no': 'No',
                'common.loading': 'Loading...',
                'common.error': 'Error',
                'common.success': 'Success'
            }
        };
        this.init();
    }

    init() {
        this.applyLanguage(this.currentLang);
        this.setupLanguageToggle();
    }

    t(key) {
        return this.translations[this.currentLang]?.[key] || key;
    }

    applyLanguage(lang) {
        this.currentLang = lang;
        localStorage.setItem('warehouse_lang', lang);
        this.translatePage();
    }

    translatePage() {
        // Переводим все элементы с data-i18n атрибутом
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translation = this.t(key);
            if (element.tagName === 'INPUT' && element.type !== 'submit' && element.type !== 'button') {
                element.placeholder = translation;
            } else if (element.tagName === 'LABEL') {
                element.textContent = translation;
            } else {
                element.textContent = translation;
            }
        });

        // Обновляем title страницы
        document.title = this.t('app.title');
    }

    setupLanguageToggle() {
        // Создаем переключатель языка, если его еще нет
        // Переключатель доступен ВСЕМ ролям: admin, manager, worker
        const existingToggle = document.getElementById('languageToggle');
        if (!existingToggle) {
            const userInfo = document.getElementById('userInfo');
            if (userInfo) {
                const langToggle = document.createElement('select');
                langToggle.id = 'languageToggle';
                langToggle.className = 'language-toggle-select';
                langToggle.innerHTML = `
                    <option value="ru" ${this.currentLang === 'ru' ? 'selected' : ''}>${this.t('lang.ru')}</option>
                    <option value="en" ${this.currentLang === 'en' ? 'selected' : ''}>${this.t('lang.en')}</option>
                `;
                langToggle.onchange = (e) => {
                    this.applyLanguage(e.target.value);
                    // Обновляем навигацию после смены языка
                    if (window.warehouseApp) {
                        window.warehouseApp.navigationManager.setupNavigation();
                        window.warehouseApp.navigationManager.setupQuickActions();
                    }
                };
                // Добавляем переключатель в начало userInfo (доступен всем ролям)
                userInfo.insertBefore(langToggle, userInfo.firstChild);
            }
        } else {
            // Обновляем существующий переключатель
            existingToggle.innerHTML = `
                <option value="ru" ${this.currentLang === 'ru' ? 'selected' : ''}>${this.t('lang.ru')}</option>
                <option value="en" ${this.currentLang === 'en' ? 'selected' : ''}>${this.t('lang.en')}</option>
            `;
        }
    }
}

