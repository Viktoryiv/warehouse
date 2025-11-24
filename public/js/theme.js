/**
 * Theme Manager - управление темами оформления
 */
class ThemeManager {
    constructor() {
        this.currentTheme = localStorage.getItem('warehouse_theme') || 'light';
        this.init();
    }

    init() {
        this.applyTheme(this.currentTheme);
        // setupThemeToggle будет вызван после инициализации i18n
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('warehouse_theme', theme);
        this.currentTheme = theme;
    }

    toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(newTheme);
        return newTheme;
    }

    setupThemeToggle() {
        // Создаем переключатель темы, если его еще нет
        // Переключатель доступен ВСЕМ ролям: admin, manager, worker
        const existingToggle = document.getElementById('themeToggle');
        if (!existingToggle) {
            const userInfo = document.getElementById('userInfo');
            if (userInfo) {
                const themeToggle = document.createElement('button');
                themeToggle.id = 'themeToggle';
                themeToggle.className = 'theme-toggle-btn';
                themeToggle.innerHTML = this.currentTheme === 'light' ? '🌙' : '☀️';
                
                // Получаем переводы через i18n, если доступен
                const getTitle = () => {
                    if (window.warehouseApp && window.warehouseApp.i18n) {
                        return this.currentTheme === 'light' 
                            ? window.warehouseApp.i18n.t('theme.dark') 
                            : window.warehouseApp.i18n.t('theme.light');
                    }
                    return this.currentTheme === 'light' ? 'Темная тема' : 'Светлая тема';
                };
                
                themeToggle.title = getTitle();
                themeToggle.onclick = () => {
                    const newTheme = this.toggleTheme();
                    themeToggle.innerHTML = newTheme === 'light' ? '🌙' : '☀️';
                    themeToggle.title = getTitle();
                };
                
                // Добавляем переключатель в начало userInfo (доступен всем ролям)
                userInfo.insertBefore(themeToggle, userInfo.firstChild);
            }
        } else {
            // Обновляем существующий переключатель
            existingToggle.innerHTML = this.currentTheme === 'light' ? '🌙' : '☀️';
            if (window.warehouseApp && window.warehouseApp.i18n) {
                existingToggle.title = this.currentTheme === 'light' 
                    ? window.warehouseApp.i18n.t('theme.dark') 
                    : window.warehouseApp.i18n.t('theme.light');
            }
        }
    }
}
