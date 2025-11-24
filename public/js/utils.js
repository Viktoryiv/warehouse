/**
 * Утилиты - вспомогательные функции
 */
class Utils {
    static formatCurrency(amount) {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB'
        }).format(amount);
    }

    static getRoleName(role, i18n = null) {
        if (i18n) {
            return i18n.t(`role.${role}`) || role;
        }
        const roles = {
            'admin': 'Администратор',
            'manager': 'Менеджер',
            'worker': 'Работник'
        };
        return roles[role] || role;
    }

    static showMessage(message, type = 'info', duration = 5000) {
        // Удаляем предыдущие сообщения того же типа
        const existingMessages = document.querySelectorAll('.toast-message');
        existingMessages.forEach(msg => {
            if (msg.dataset.type === type) {
                msg.remove();
            }
        });

        const messageDiv = document.createElement('div');
        messageDiv.className = `toast-message toast-${type}`;
        messageDiv.dataset.type = type;
        messageDiv.innerHTML = `
            <div class="toast-content">
                <span class="toast-icon">${this.getIcon(type)}</span>
                <span class="toast-text">${message}</span>
                <button class="toast-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;

        document.body.appendChild(messageDiv);

        // Анимация появления
        setTimeout(() => {
            messageDiv.classList.add('show');
        }, 10);

        // Автоматическое удаление
        setTimeout(() => {
            messageDiv.classList.remove('show');
            setTimeout(() => {
                messageDiv.remove();
            }, 300);
        }, duration);
    }

    static getIcon(type) {
        const icons = {
            'success': '✓',
            'error': '✕',
            'warning': '⚠',
            'info': 'ℹ'
        };
        return icons[type] || 'ℹ';
    }

    static formatDate(date, format = 'ru') {
        const d = new Date(date);
        if (format === 'ru') {
            return d.toLocaleDateString('ru-RU', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
        }
        return d.toISOString().split('T')[0];
    }

    static formatDateTime(date) {
        const d = new Date(date);
        return d.toLocaleString('ru-RU', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

