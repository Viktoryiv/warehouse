/**
 * Users Module - управление пользователями
 */
class UsersManager {
    constructor(api, auth, utils, i18n) {
        this.api = api;
        this.auth = auth;
        this.utils = utils;
        this.i18n = i18n;
        this.users = [];
    }

    async loadUsers() {
        if (this.auth.isAdmin()) {
            try {
                this.users = await this.api.fetchAPI('/users') || [];
                this.renderUsers();
                return this.users;
            } catch (error) {
                console.error('Error loading users:', error);
                const errorMsg = this.i18n ? this.i18n.t('users.loadError') : 'Ошибка при загрузке пользователей';
                this.utils.showMessage(errorMsg, 'error');
                return [];
            }
        }
        return [];
    }

    renderUsers() {
        const tbody = document.getElementById('usersTable');
        if (!tbody) return;

        if (this.users.length === 0) {
            const noUsersText = this.i18n ? this.i18n.t('users.noUsers') : 'Пользователи не найдены';
            tbody.innerHTML = `<tr><td colspan="7" style="text-align: center;">${noUsersText}</td></tr>`;
            return;
        }

        tbody.innerHTML = this.users.map(user => {
            const roleName = this.i18n ? this.i18n.t(`role.${user.role}`) : this.utils.getRoleName(user.role);
            const statusText = user.is_active ? 
                (this.i18n ? this.i18n.t('users.active') : 'Активен') : 
                (this.i18n ? this.i18n.t('users.inactive') : 'Неактивен');
            const editText = this.i18n ? this.i18n.t('users.editButton') : 'Редактировать';
            const deleteText = this.i18n ? this.i18n.t('users.deleteButton') : 'Удалить';
            
            return `
            <tr>
                <td>${user.username}</td>
                <td>${user.email}</td>
                <td>${user.full_name}</td>
                <td>${roleName}</td>
                <td>
                    <span class="status-badge ${user.is_active ? 'status-normal' : 'status-out'}">
                        ${statusText}
                    </span>
                </td>
                <td>${new Date(user.created_at).toLocaleDateString(this.i18n && this.i18n.currentLang === 'en' ? 'en-US' : 'ru-RU')}</td>
                <td class="actions-cell">
                    <div class="action-buttons-horizontal">
                        <button onclick="warehouseApp.editUser(${user.id})" class="btn btn-primary btn-sm">✏️ ${editText}</button>
                        ${user.is_active ? `
                            <button onclick="warehouseApp.blockUser(${user.id})" class="btn btn-warning btn-sm">🔒 ${this.i18n ? this.i18n.t('users.block') : 'Заблокировать'}</button>
                        ` : `
                            <button onclick="warehouseApp.unblockUser(${user.id})" class="btn btn-success btn-sm">🔓 ${this.i18n ? this.i18n.t('users.unblock') : 'Разблокировать'}</button>
                        `}
                        <button onclick="warehouseApp.deleteUser(${user.id})" class="btn btn-danger btn-sm">🗑️ ${deleteText}</button>
                    </div>
                </td>
            </tr>
        `;
        }).join('');
    }

    async addUser() {
        if (!this.auth.isAdmin()) {
            const errorMsg = this.i18n ? this.i18n.t('users.noRights') : 'У вас нет прав для управления пользователями';
            this.utils.showMessage(errorMsg, 'error');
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
            const errorMsg = this.i18n ? this.i18n.t('users.allFieldsRequired') : 'Все поля обязательны для заполнения';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        if (user.password.length < 6) {
            const errorMsg = this.i18n ? this.i18n.t('users.passwordMinLength') : 'Пароль должен содержать минимум 6 символов';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        try {
            const response = await this.api.fetchAPI('/users', {
                method: 'POST',
                body: JSON.stringify(user)
            });

            console.log('Add user response:', response);

            if (response && response.message) {
                this.utils.showMessage(response.message, 'success');
                document.getElementById('userForm').reset();
                await this.loadUsers();
            } else if (response && response.error) {
                this.utils.showMessage(response.error, 'error');
            } else {
                const errorMsg = this.i18n ? this.i18n.t('users.unknownError') + ': ' + this.i18n.t('users.addError') : 'Неизвестная ошибка при добавлении пользователя';
                this.utils.showMessage(errorMsg, 'error');
            }
        } catch (error) {
            console.error('Error adding user:', error);
            const errorMsg = this.i18n ? this.i18n.t('users.addError') + ': ' + error.message : 'Ошибка при добавлении пользователя: ' + error.message;
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    async deleteUser(userId) {
        if (!this.auth.isAdmin()) {
            this.utils.showMessage('У вас нет прав для удаления пользователей', 'error');
            return;
        }

        const user = this.users.find(u => u.id === userId);
        if (!user) {
            const errorMsg = this.i18n ? this.i18n.t('users.userNotFound') : 'Пользователь не найден';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        if (userId === this.auth.user.id) {
            const errorMsg = this.i18n ? this.i18n.t('users.cannotDeleteSelf') : 'Нельзя удалить собственный аккаунт';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        const confirmText = this.i18n ? 
            `${this.i18n.t('users.deleteConfirm')} "${user.username}"?` : 
            `Вы уверены, что хотите удалить пользователя "${user.username}"?`;
        if (!confirm(confirmText)) {
            return;
        }

        try {
            const response = await this.api.fetchAPI(`/users/${userId}`, {
                method: 'DELETE'
            });

            if (response && response.message) {
                this.utils.showMessage(response.message, 'success');
                await this.loadUsers();
            } else if (response && response.error) {
                this.utils.showMessage(response.error, 'error');
            } else {
                const errorMsg = this.i18n ? this.i18n.t('users.unknownError') + ': ' + this.i18n.t('users.deleteError') : 'Неизвестная ошибка при удалении пользователя';
                this.utils.showMessage(errorMsg, 'error');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            const errorMsg = this.i18n ? this.i18n.t('users.deleteError') + ': ' + error.message : 'Ошибка при удалении пользователя: ' + error.message;
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    editUser(userId) {
        if (!this.auth.isAdmin()) {
            const errorMsg = this.i18n ? this.i18n.t('users.noRights') : 'У вас нет прав для редактирования пользователей';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        const user = this.users.find(u => u.id === userId);
        if (!user) {
            const errorMsg = this.i18n ? this.i18n.t('users.userNotFound') : 'Пользователь не найден';
            this.utils.showMessage(errorMsg, 'error');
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
            const errorMsg = this.i18n ? this.i18n.t('users.noRights') : 'У вас нет прав для редактирования пользователей';
            this.utils.showMessage(errorMsg, 'error');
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
            const errorMsg = this.i18n ? this.i18n.t('users.allFieldsRequired') : 'Все поля обязательны для заполнения';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        try {
            const response = await this.api.fetchAPI(`/users/${user.id}`, {
                method: 'PUT',
                body: JSON.stringify(user)
            });

            console.log('Update user response:', response);

            if (response && response.message) {
                this.utils.showMessage(response.message, 'success');
                this.closeEditModal();
                await this.loadUsers();
            } else if (response && response.error) {
                this.utils.showMessage(response.error, 'error');
            } else {
                const errorMsg = this.i18n ? this.i18n.t('users.unknownError') + ': ' + this.i18n.t('users.updateError') : 'Неизвестная ошибка при обновлении пользователя';
                this.utils.showMessage(errorMsg, 'error');
            }
        } catch (error) {
            console.error('Error updating user:', error);
            const errorMsg = this.i18n ? this.i18n.t('users.updateError') + ': ' + error.message : 'Ошибка при обновлении пользователя: ' + error.message;
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    async blockUser(userId) {
        if (!this.auth.isAdmin()) {
            const errorMsg = this.i18n ? this.i18n.t('users.noRights') : 'У вас нет прав для блокировки пользователей';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        const user = this.users.find(u => u.id === userId);
        if (!user) {
            const errorMsg = this.i18n ? this.i18n.t('users.userNotFound') : 'Пользователь не найден';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        if (userId === this.auth.user.id) {
            const errorMsg = this.i18n ? (this.i18n.t('users.cannotBlockSelf') || 'Нельзя заблокировать собственный аккаунт') : 'Нельзя заблокировать собственный аккаунт';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        try {
            const response = await this.api.fetchAPI(`/users/${userId}/block`, {
                method: 'PUT'
            });

            if (response && response.message) {
                this.utils.showMessage(response.message, 'success');
                await this.loadUsers();
            } else if (response && response.error) {
                this.utils.showMessage(response.error, 'error');
            } else {
                const errorMsg = this.i18n ? (this.i18n.t('users.unknownError') || 'Неизвестная ошибка') + ': ' + (this.i18n.t('users.blockError') || 'Ошибка при блокировке') : 'Неизвестная ошибка при блокировке пользователя';
                this.utils.showMessage(errorMsg, 'error');
            }
        } catch (error) {
            console.error('Error blocking user:', error);
            const errorMsg = this.i18n ? (this.i18n.t('users.blockError') || 'Ошибка при блокировке пользователя') + ': ' + error.message : 'Ошибка при блокировке пользователя: ' + error.message;
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    async unblockUser(userId) {
        if (!this.auth.isAdmin()) {
            const errorMsg = this.i18n ? this.i18n.t('users.noRights') : 'У вас нет прав для разблокировки пользователей';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        const user = this.users.find(u => u.id === userId);
        if (!user) {
            const errorMsg = this.i18n ? this.i18n.t('users.userNotFound') : 'Пользователь не найден';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        try {
            const response = await this.api.fetchAPI(`/users/${userId}/unblock`, {
                method: 'PUT'
            });

            if (response && response.message) {
                this.utils.showMessage(response.message, 'success');
                await this.loadUsers();
            } else if (response && response.error) {
                this.utils.showMessage(response.error, 'error');
            } else {
                const errorMsg = this.i18n ? (this.i18n.t('users.unknownError') || 'Неизвестная ошибка') + ': ' + (this.i18n.t('users.unblockError') || 'Ошибка при разблокировке') : 'Неизвестная ошибка при разблокировке пользователя';
                this.utils.showMessage(errorMsg, 'error');
            }
        } catch (error) {
            console.error('Error unblocking user:', error);
            const errorMsg = this.i18n ? (this.i18n.t('users.unblockError') || 'Ошибка при разблокировке пользователя') + ': ' + error.message : 'Ошибка при разблокировке пользователя: ' + error.message;
            this.utils.showMessage(errorMsg, 'error');
        }
    }
}

