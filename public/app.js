const TOKEN_KEY = 'counterpoint.accessToken';
const API_ROOT = '/api';

const state = {
    token: localStorage.getItem(TOKEN_KEY),
    user: null,
    productPage: 1,
    salesPage: 1,
    salesTotalPages: 0,
    cart: new Map(),
    checkoutProducts: [],
    activeView: 'catalog',
};

const byId = (id) => document.getElementById(id);
const money = (value) => new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'THB',
}).format(Number(value) || 0);

function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined && text !== null) element.textContent = String(text);
    if (className) element.className = className;
    return element;
}

function setNotice(id, message = '', kind = '') {
    const target = byId(id);
    target.textContent = message;
    target.className = `notice${kind ? ` ${kind}` : ''}`;
}

function queryString(values) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
        if (value !== '' && value !== undefined && value !== null) {
            params.set(key, String(value));
        }
    }
    return params.toString();
}

async function api(path, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set('Accept', 'application/json');
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');
    if (state.token) headers.set('Authorization', `Bearer ${state.token}`);

    let response;
    try {
        response = await fetch(`${API_ROOT}${path}`, {
            ...options,
            headers,
            body: options.body === undefined
                ? undefined
                : JSON.stringify(options.body),
        });
    } catch (error) {
        throw new Error(`Could not reach the API: ${error.message}`);
    }

    const responseText = await response.text();
    let payload;
    if (responseText) {
        try {
            payload = JSON.parse(responseText);
        } catch {
            payload = responseText;
        }
    }

    if (!response.ok) {
        const message = payload && typeof payload === 'object'
            ? payload.message || payload.error
            : payload;
        if (response.status === 401 && state.token) {
            signOut(false);
            setNotice('login-notice', 'Your session expired. Please sign in again.', 'error');
        }
        throw new Error(message || `Request failed (${response.status})`);
    }
    return payload;
}

function signOut(showMessage = true) {
    state.token = null;
    state.user = null;
    localStorage.removeItem(TOKEN_KEY);
    byId('identity').hidden = true;
    byId('console').hidden = true;
    byId('login-panel').hidden = false;
    byId('login-form').reset();
    byId('login-form').elements.password.value = '';
    if (showMessage) setNotice('login-notice', 'You have signed out.');
}

function showConsole(user) {
    state.user = user;
    const isAdmin = user.role === 'admin';
    byId('identity').hidden = false;
    byId('identity-name').textContent = user.username;
    byId('identity-role').textContent = `${user.role} · staff #${user.id}`;
    byId('login-panel').hidden = true;
    byId('console').hidden = false;
    document.querySelectorAll('[data-admin-only]').forEach((element) => {
        element.hidden = !isAdmin;
    });
    byId('cashier-filter-label').hidden = !isAdmin;
    if (!isAdmin && state.activeView === 'summary') selectView('catalog');
}

function selectView(name) {
    if (
        ['summary', 'staff'].includes(name) &&
        state.user?.role !== 'admin'
    ) return;
    state.activeView = name;
    document.querySelectorAll('.view').forEach((view) => {
        view.hidden = view.id !== `view-${name}`;
    });
    document.querySelectorAll('.nav [data-view]').forEach((button) => {
        if (button.dataset.view === name) {
            button.setAttribute('aria-current', 'page');
        } else {
            button.removeAttribute('aria-current');
        }
    });

    if (name === 'catalog') loadProducts();
    if (name === 'checkout') loadCheckoutProducts();
    if (name === 'sales') loadSales();
    if (name === 'summary') loadSummary();
    if (name === 'staff') loadStaff();
}

async function checkHealth() {
    const dot = byId('health-dot');
    try {
        const response = await fetch('/health');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        dot.className = 'health-dot ok';
        byId('health-status').textContent = 'API is reachable';
    } catch {
        dot.className = 'health-dot bad';
        byId('health-status').textContent = 'API is unavailable';
    }
}

function productQuery(page) {
    const form = byId('product-filters');
    const values = new FormData(form);
    return queryString({
        search: values.get('search')?.trim(),
        categoryId: values.get('categoryId'),
        isForSale: values.get('isForSale'),
        sortBy: values.get('sortBy'),
        sortOrder: values.get('sortOrder'),
        page,
        limit: values.get('limit'),
    });
}

function renderProducts(products, page, limit) {
    const rows = byId('product-rows');
    rows.replaceChildren();
    if (!products.length) {
        const row = node('tr');
        const cell = node('td', 'No products found.', 'empty');
        cell.colSpan = 7;
        row.append(cell);
        rows.append(row);
    }

    for (const product of products) {
        const row = node('tr');
        const idCell = node('td');
        idCell.append(node('strong', `#${product.id}`), node('br'), node('small', product.code));
        const nameCell = node('td');
        nameCell.append(node('strong', product.name));
        if (product.description) nameCell.append(node('br'), node('small', product.description));
        row.append(
            idCell,
            nameCell,
            node('td', product.categoryId),
            node('td', money(product.price), 'number'),
            node('td', product.stock, 'number'),
        );
        const statusCell = node('td');
        statusCell.append(node('span', product.isForSale ? 'For sale' : 'Not for sale', `badge${product.isForSale ? '' : ' off'}`));
        row.append(statusCell);

        const actions = node('div', undefined, 'row-actions');
        const viewButton = node('button', 'View', 'secondary');
        viewButton.type = 'button';
        viewButton.addEventListener('click', () => inspectProduct(product.id));
        actions.append(viewButton);
        if (state.user?.role === 'admin') {
            const editButton = node('button', 'Edit', 'secondary');
            editButton.type = 'button';
            editButton.addEventListener('click', () => editProduct(product.id));
            const deleteButton = node('button', 'Delete', 'danger');
            deleteButton.type = 'button';
            deleteButton.addEventListener('click', () => deleteProduct(product.id));
            actions.append(editButton, deleteButton);
        }
        const actionsCell = node('td');
        actionsCell.append(actions);
        row.append(actionsCell);
        rows.append(row);
    }

    byId('products-page').textContent = `Page ${page}${products.length < limit ? '' : ' · more may be available'}`;
    byId('products-previous').disabled = page <= 1;
    byId('products-next').disabled = products.length < limit;
}

async function loadProducts() {
    if (!state.user) return;
    const formValues = new FormData(byId('product-filters'));
    const limit = Number(formValues.get('limit')) || 20;
    byId('products-previous').disabled = true;
    byId('products-next').disabled = true;
    setNotice('product-notice', 'Loading products…');
    try {
        const products = await api(`/products?${productQuery(state.productPage)}`);
        renderProducts(products, state.productPage, limit);
        setNotice('product-notice', `${products.length} product${products.length === 1 ? '' : 's'} on this page.`);
    } catch (error) {
        renderProducts([], state.productPage, limit);
        setNotice('product-notice', error.message, 'error');
    }
}

async function inspectProduct(id) {
    setNotice('product-notice', `Loading product #${id}…`);
    try {
        const product = await api(`/products/${id}`);
        const detail = byId('product-detail');
        detail.replaceChildren();
        const heading = node('div', undefined, 'panel-heading');
        const info = node('div');
        info.append(node('h3', `${product.name} · #${product.id}`));
        info.append(node('p', product.description || 'No description provided.', 'muted'));
        const close = node('button', 'Close', 'secondary');
        close.type = 'button';
        close.addEventListener('click', () => { detail.hidden = true; });
        heading.append(info, close);
        const grid = node('div', undefined, 'detail-grid');
        for (const [label, value] of [
            ['Code', product.code],
            ['Category ID', product.categoryId],
            ['Related sale ID', product.saleId],
            ['Price', money(product.price)],
            ['Stock', product.stock],
            ['Status', product.isForSale ? 'For sale' : 'Not for sale'],
        ]) {
            const item = node('div');
            item.append(node('span', label), node('strong', value));
            grid.append(item);
        }
        detail.append(heading, grid);
        detail.hidden = false;
        detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setNotice('product-notice', `Product #${id} loaded.`);
    } catch (error) {
        setNotice('product-notice', error.message, 'error');
    }
}

function clearProductForm() {
    const form = byId('product-form');
    form.reset();
    form.elements.id.value = '';
    form.elements.isForSale.checked = true;
    byId('product-form-title').textContent = 'Add a product';
    form.hidden = true;
}

async function editProduct(id) {
    try {
        const product = await api(`/products/${id}`);
        const form = byId('product-form');
        form.elements.id.value = product.id;
        form.elements.name.value = product.name;
        form.elements.code.value = product.code;
        form.elements.categoryId.value = product.categoryId;
        form.elements.saleId.value = product.saleId;
        form.elements.price.value = product.price;
        form.elements.stock.value = product.stock;
        form.elements.isForSale.checked = product.isForSale;
        form.elements.description.value = product.description || '';
        byId('product-form-title').textContent = `Edit product #${product.id}`;
        form.hidden = false;
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setNotice('product-notice', `Editing ${product.name}.`);
    } catch (error) {
        setNotice('product-notice', error.message, 'error');
    }
}

async function deleteProduct(id) {
    if (!window.confirm(`Delete product #${id}? This cannot be undone.`)) return;
    try {
        await api(`/products/${id}`, { method: 'DELETE' });
        setNotice('product-notice', `Product #${id} deleted.`, 'success');
        await loadProducts();
    } catch (error) {
        setNotice('product-notice', error.message, 'error');
    }
}

async function saveProduct(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const id = values.get('id');
    const body = {
        name: values.get('name').trim(),
        code: values.get('code').trim(),
        categoryId: Number(values.get('categoryId')),
        saleId: Number(values.get('saleId')),
        price: Number(values.get('price')),
        stock: Number(values.get('stock')),
        isForSale: form.elements.isForSale.checked,
        description: values.get('description').trim() || null,
    };
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
        const saved = await api(id ? `/products/${id}` : '/products', {
            method: id ? 'PATCH' : 'POST',
            body,
        });
        setNotice('product-notice', `Product ${saved.name} saved.`, 'success');
        clearProductForm();
        byId('product-detail').hidden = true;
        await loadProducts();
    } catch (error) {
        setNotice('product-notice', error.message, 'error');
    } finally {
        submit.disabled = false;
    }
}

function renderCheckoutProducts(products) {
    state.checkoutProducts = products;
    const container = byId('checkout-products');
    container.replaceChildren();
    const available = products.filter((product) => product.isForSale && product.stock > 0);
    if (!available.length) {
        container.append(node('p', 'No available products found. Try another search.', 'empty'));
        return;
    }

    for (const product of available) {
        const row = node('div', undefined, 'checkout-product');
        const info = node('div');
        info.append(node('strong', product.name));
        info.append(node('p', `${money(product.price)} · ${product.stock} in stock · #${product.id}`));
        const add = node('button', state.cart.has(product.id) ? 'Added' : 'Add');
        add.type = 'button';
        add.disabled = state.cart.has(product.id);
        add.addEventListener('click', () => {
            state.cart.set(product.id, { product, quantity: 1 });
            renderCart();
            renderCheckoutProducts(state.checkoutProducts);
        });
        row.append(info, add);
        container.append(row);
    }
}

async function loadCheckoutProducts() {
    if (!state.user) return;
    const search = byId('checkout-search').value.trim();
    setNotice('checkout-notice', 'Loading available products…');
    try {
        const query = queryString({
            search,
            isForSale: true,
            sortBy: 'name',
            sortOrder: 'asc',
            page: 1,
            limit: 100,
        });
        const products = await api(`/products?${query}`);
        renderCheckoutProducts(products);
        setNotice('checkout-notice', `${products.length} matching product${products.length === 1 ? '' : 's'} loaded.`);
    } catch (error) {
        renderCheckoutProducts([]);
        setNotice('checkout-notice', error.message, 'error');
    }
}

function renderCart() {
    const container = byId('cart-items');
    container.replaceChildren();
    if (!state.cart.size) {
        container.append(node('p', 'Your cart is empty.', 'empty'));
    }

    let total = 0;
    for (const [id, entry] of state.cart) {
        const { product, quantity } = entry;
        total += Number(product.price) * quantity;
        const row = node('div', undefined, 'cart-row');
        const info = node('div');
        info.append(node('strong', product.name));
        info.append(node('p', `${money(product.price)} each · max ${product.stock}`));
        const input = node('input');
        input.type = 'number';
        input.min = '1';
        input.max = String(product.stock);
        input.step = '1';
        input.value = String(quantity);
        input.setAttribute('aria-label', `Quantity for ${product.name}`);
        input.addEventListener('change', () => {
            const nextQuantity = Number(input.value);
            if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 1 || nextQuantity > product.stock) {
                input.value = String(state.cart.get(id).quantity);
                setNotice('payment-notice', `Choose a quantity between 1 and ${product.stock} for ${product.name}.`, 'error');
                return;
            }
            state.cart.set(id, { product, quantity: nextQuantity });
            renderCart();
        });
        const remove = node('button', 'Remove', 'danger');
        remove.type = 'button';
        remove.addEventListener('click', () => {
            state.cart.delete(id);
            renderCart();
            renderCheckoutProducts(state.checkoutProducts);
        });
        row.append(info, input, remove);
        container.append(row);
    }
    byId('cart-total').textContent = money(total);
    byId('submit-checkout').disabled = state.cart.size === 0;
}

async function submitCheckout(event) {
    event.preventDefault();
    if (!state.cart.size) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const body = {
        userId: Number(values.get('userId')),
        cashReceived: Number(values.get('cashReceived')),
        items: [...state.cart.entries()].map(([productId, entry]) => ({
            productId,
            quantity: entry.quantity,
        })),
    };
    byId('submit-checkout').disabled = true;
    byId('checkout-receipt').hidden = true;
    setNotice('payment-notice', 'Submitting checkout…');
    try {
        const receipt = await api('/checkout', { method: 'POST', body });
        state.cart.clear();
        renderCart();
        await Promise.all([loadCheckoutProducts(), loadProducts()]);
        const result = byId('checkout-receipt');
        result.replaceChildren(
            node('strong', `Checkout complete · sale #${receipt.saleId}`),
            node('p', `Total ${money(receipt.total)} · received ${money(receipt.cashReceived)} · change ${money(receipt.changeGiven)}`),
        );
        result.hidden = false;
        setNotice('payment-notice', 'Sale recorded and stock updated.', 'success');
    } catch (error) {
        setNotice('payment-notice', error.message, 'error');
    } finally {
        byId('submit-checkout').disabled = state.cart.size === 0;
    }
}

function salesQuery(page) {
    const values = new FormData(byId('sales-filters'));
    return queryString({
        q: values.get('q')?.trim(),
        cashierId: state.user?.role === 'admin' ? values.get('cashierId') : '',
        dateFrom: values.get('dateFrom'),
        dateTo: values.get('dateTo'),
        sortBy: values.get('sortBy'),
        sortOrder: values.get('sortOrder'),
        page,
        limit: values.get('limit'),
    });
}

function renderSales(result) {
    const rows = byId('sales-rows');
    rows.replaceChildren();
    if (!result.data.length) {
        const row = node('tr');
        const cell = node('td', 'No sales found.', 'empty');
        cell.colSpan = 7;
        row.append(cell);
        rows.append(row);
    }
    for (const sale of result.data) {
        const row = node('tr');
        row.append(
            node('td', `#${sale.id}`, 'number'),
            node('td', `${sale.customerName || 'Customer'} (#${sale.userId})`),
            node('td', sale.cashierName || (sale.cashierId ? `Staff #${sale.cashierId}` : '—')),
            node('td', money(sale.total), 'number'),
            node('td', money(sale.cashReceived), 'number'),
            node('td', new Date(sale.createdAt).toLocaleString()),
        );
        const actionCell = node('td');
        const detail = node('button', 'Details', 'secondary');
        detail.type = 'button';
        detail.addEventListener('click', () => loadSaleDetail(sale.id));
        actionCell.append(detail);
        row.append(actionCell);
        rows.append(row);
    }
}

async function loadSales() {
    if (!state.user) return;
    setNotice('sales-notice', 'Loading sales…');
    byId('sales-previous').disabled = true;
    byId('sales-next').disabled = true;
    try {
        const result = await api(`/sales?${salesQuery(state.salesPage)}`);
        state.salesTotalPages = result.pagination.totalPages;
        renderSales(result);
        byId('sales-page').textContent = `Page ${result.pagination.page} of ${result.pagination.totalPages}`;
        byId('sales-previous').disabled = result.pagination.page <= 1;
        byId('sales-next').disabled = result.pagination.page >= result.pagination.totalPages;
        setNotice('sales-notice', `${result.pagination.totalRecords} matching sale${result.pagination.totalRecords === 1 ? '' : 's'}.`);
    } catch (error) {
        renderSales({ data: [] });
        setNotice('sales-notice', error.message, 'error');
    }
}

async function loadSaleDetail(id) {
    const detail = byId('sale-detail');
    detail.hidden = false;
    detail.replaceChildren(node('p', `Loading sale #${id}…`));
    try {
        const sale = await api(`/sales/${id}`);
        detail.replaceChildren();
        const heading = node('div', undefined, 'panel-heading');
        const title = node('div');
        title.append(node('h3', `Sale #${sale.id}`));
        title.append(node('p', `Customer ${sale.customer.username} (#${sale.customer.id}) · ${sale.cashier?.username || 'No cashier recorded'}`, 'muted'));
        const close = node('button', 'Close', 'secondary');
        close.type = 'button';
        close.addEventListener('click', () => { detail.hidden = true; });
        heading.append(title, close);
        const stats = node('div', undefined, 'detail-grid');
        for (const [label, value] of [
            ['Total', money(sale.total)],
            ['Cash received', money(sale.cashReceived)],
            ['Change', money(sale.changeGiven)],
            ['Created', new Date(sale.createdAt).toLocaleString()],
        ]) {
            const item = node('div');
            item.append(node('span', label), node('strong', value));
            stats.append(item);
        }
        const table = node('div', undefined, 'table-wrap');
        const tableElement = node('table');
        const head = node('thead');
        const header = node('tr');
        for (const label of ['Product', 'Code', 'Quantity', 'Unit price', 'Line total']) header.append(node('th', label));
        head.append(header);
        const body = node('tbody');
        for (const item of sale.items) {
            const row = node('tr');
            row.append(
                node('td', item.productName),
                node('td', item.code),
                node('td', item.quantity),
                node('td', money(item.unitPrice)),
                node('td', money(item.lineTotal)),
            );
            body.append(row);
        }
        tableElement.append(head, body);
        table.append(tableElement);
        detail.append(heading, stats, node('h3', 'Items'), table);
        detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) {
        detail.replaceChildren(node('p', error.message, 'notice error'));
    }
}

function renderSummary(result) {
    const summary = result.summary;
    const metrics = byId('summary-metrics');
    metrics.replaceChildren();
    const values = [
        ['Revenue', money(summary.revenue)],
        ['Sales', summary.saleCount],
        ['Average sale', money(summary.averageSale)],
        ['Items sold', summary.quantitySold],
    ];
    for (const [label, value] of values) {
        const metric = node('div', undefined, 'metric');
        metric.append(node('span', label), node('strong', value));
        metrics.append(metric);
    }

    const rows = byId('cashier-summary-rows');
    rows.replaceChildren();
    if (!result.byCashier.length) {
        const row = node('tr');
        const cell = node('td', 'No cashier sales match these filters.', 'empty');
        cell.colSpan = 5;
        row.append(cell);
        rows.append(row);
    }
    for (const cashier of result.byCashier) {
        const row = node('tr');
        row.append(
            node('td', cashier.cashierName || (cashier.cashierId ? `Staff #${cashier.cashierId}` : 'Unassigned')),
            node('td', money(cashier.revenue)),
            node('td', cashier.saleCount),
            node('td', money(cashier.averageSale)),
            node('td', cashier.quantitySold),
        );
        rows.append(row);
    }
}

function summaryQuery() {
    const values = new FormData(byId('summary-filters'));
    return queryString({
        q: values.get('q')?.trim(),
        cashierId: values.get('cashierId'),
        dateFrom: values.get('dateFrom'),
        dateTo: values.get('dateTo'),
    });
}

async function loadSummary() {
    if (state.user?.role !== 'admin') return;
    setNotice('summary-notice', 'Loading summary…');
    try {
        const summary = await api(`/sales/summary?${summaryQuery()}`);
        renderSummary(summary);
        setNotice('summary-notice', 'Summary updated.');
    } catch (error) {
        setNotice('summary-notice', error.message, 'error');
    }
}

async function loadStaff() {
    if (state.user?.role !== 'admin') return;
    setNotice('staff-notice', 'Loading staff accounts…');
    try {
        const accounts = await api('/auth/staff');
        const rows = byId('staff-rows');
        const select = byId('staff-password-form').elements.staffId;
        const selectedId = select.value;
        rows.replaceChildren();
        select.replaceChildren(node('option', 'Select a staff account'));
        select.options[0].value = '';

        if (!accounts.length) {
            const row = node('tr');
            const cell = node('td', 'No staff accounts found.', 'empty');
            cell.colSpan = 5;
            row.append(cell);
            rows.append(row);
        }

        for (const account of accounts) {
            const option = node('option', `${account.username} (#${account.id}) · ${account.role}`);
            option.value = String(account.id);
            select.append(option);

            const row = node('tr');
            row.append(
                node('td', `#${account.id}`),
                node('td', account.username),
                node('td', account.role),
                node('td', account.isActive ? 'Active' : 'Inactive'),
            );
            const actionCell = node('td');
            const choose = node('button', 'Set password', 'secondary');
            choose.type = 'button';
            choose.addEventListener('click', () => {
                select.value = String(account.id);
                byId('staff-password-form').scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                });
                byId('staff-password-form').elements.password.focus();
            });
            actionCell.append(choose);
            row.append(actionCell);
            rows.append(row);
        }
        if (accounts.some((account) => String(account.id) === selectedId)) {
            select.value = selectedId;
        }
        setNotice('staff-notice', `${accounts.length} staff account${accounts.length === 1 ? '' : 's'} loaded.`);
    } catch (error) {
        setNotice('staff-notice', error.message, 'error');
    }
}

async function resetStaffPassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const id = values.get('staffId');
    const password = values.get('password');
    const confirmPassword = values.get('confirmPassword');

    if (password !== confirmPassword) {
        setNotice('staff-password-notice', 'The passwords do not match.', 'error');
        return;
    }

    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    setNotice('staff-password-notice', 'Updating password…');
    try {
        const result = await api(`/auth/staff/${encodeURIComponent(id)}/password`, {
            method: 'PATCH',
            body: { password },
        });
        form.elements.password.value = '';
        form.elements.confirmPassword.value = '';
        setNotice('staff-password-notice', `${result.staff.username}'s password was reset. They can now sign in with the new password.`, 'success');
        await loadStaff();
    } catch (error) {
        setNotice('staff-password-notice', error.message, 'error');
    } finally {
        button.disabled = false;
    }
}

function bindEvents() {
    byId('login-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('[type="submit"]');
        button.disabled = true;
        setNotice('login-notice', 'Signing in…');
        try {
            const values = new FormData(form);
            const result = await api('/auth/login', {
                method: 'POST',
                body: {
                    username: values.get('username').trim(),
                    password: values.get('password'),
                },
            });
            state.token = result.accessToken;
            localStorage.setItem(TOKEN_KEY, state.token);
            form.elements.password.value = '';
            showConsole(result.user);
            selectView('catalog');
        } catch (error) {
            setNotice('login-notice', error.message, 'error');
        } finally {
            button.disabled = false;
        }
    });

    byId('logout-button').addEventListener('click', () => signOut());
    document.querySelectorAll('.nav [data-view]').forEach((button) => {
        button.addEventListener('click', () => selectView(button.dataset.view));
    });

    byId('product-filters').addEventListener('submit', (event) => {
        event.preventDefault();
        state.productPage = 1;
        loadProducts();
    });
    byId('reload-products').addEventListener('click', loadProducts);
    byId('products-previous').addEventListener('click', () => {
        if (state.productPage > 1) {
            state.productPage -= 1;
            loadProducts();
        }
    });
    byId('products-next').addEventListener('click', () => {
        state.productPage += 1;
        loadProducts();
    });
    byId('show-product-form').addEventListener('click', () => {
        clearProductForm();
        byId('product-form').hidden = false;
        byId('product-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    byId('cancel-product-form').addEventListener('click', clearProductForm);
    byId('product-form').addEventListener('submit', saveProduct);

    byId('checkout-search').addEventListener('input', () => {
        window.clearTimeout(state.checkoutSearchTimer);
        state.checkoutSearchTimer = window.setTimeout(loadCheckoutProducts, 250);
    });
    byId('reload-checkout-products').addEventListener('click', loadCheckoutProducts);
    byId('checkout-form').addEventListener('submit', submitCheckout);

    byId('sales-filters').addEventListener('submit', (event) => {
        event.preventDefault();
        state.salesPage = 1;
        loadSales();
    });
    byId('reload-sales').addEventListener('click', loadSales);
    byId('sales-previous').addEventListener('click', () => {
        if (state.salesPage > 1) {
            state.salesPage -= 1;
            loadSales();
        }
    });
    byId('sales-next').addEventListener('click', () => {
        if (state.salesPage < state.salesTotalPages) {
            state.salesPage += 1;
            loadSales();
        }
    });

    byId('summary-filters').addEventListener('submit', (event) => {
        event.preventDefault();
        loadSummary();
    });
    byId('reload-summary').addEventListener('click', loadSummary);

    byId('reload-staff').addEventListener('click', loadStaff);
    byId('staff-password-form').addEventListener('submit', resetStaffPassword);
}

async function restoreSession() {
    if (!state.token) return;
    try {
        const user = await api('/auth/me');
        showConsole(user);
        selectView('catalog');
    } catch {
        localStorage.removeItem(TOKEN_KEY);
        state.token = null;
    }
}

bindEvents();
checkHealth();
restoreSession();


const SYMBOL = "฿";
const DENOMS = [1000, 500, 100, 50, 20, 10, 5, 2, 1];
const MAX_DIGITS = 9;

const formatAmount = (value) => `${SYMBOL}${value.toLocaleString("en-US")}`;
const sortedDenoms = [...DENOMS].filter((v) => v > 0).sort((a, b) => b - a);

// State (defaults to Bills pad since there is no separate list)
let mode = "count"; // "count" | "break"
let padLayout = "bills"; // "digits" | "bills"
let billStep = 1; // 1 (add) | -1 (subtract)
let activeIndex = 0;
let overwriteNext = true;
const counts = sortedDenoms.map(() => 0);
let breakAmount = 0;

// DOM refs
const totalEl = document.getElementById("total");
const countMetaEl = document.getElementById("count-meta");
const activeReadoutEl = document.getElementById("active-readout");
const targetDisplayEl = document.getElementById("target-display");
const resultsEl = document.getElementById("breakdown-results");
const activeTargetEl = document.getElementById("active-target");
const cashReceivedInput = document.getElementById("cash-received-input");
const cashNumpadEl = document.getElementById("cash-numpad");
const nextBtn = document.getElementById("next-btn");
const padDigitsBtn = document.getElementById("pad-digits");
const padBillsBtn = document.getElementById("pad-bills");
const keypadDigitsEl = document.getElementById("keypad-digits");
const keypadBillsEl = document.getElementById("keypad-bills");

// Build bill-denomination keypad buttons from sortedDenoms
const billKeyEls = sortedDenoms.map((value, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "key key-bill";
    btn.dataset.active = String(idx === 0);

    const main = document.createElement("span");
    main.textContent = formatAmount(value);

    const badge = document.createElement("span");
    badge.className = "key-sub";
    badge.textContent = "×0";

    btn.append(main, badge);
    btn.addEventListener("click", () => tapDenomKey(idx));
    keypadBillsEl.appendChild(btn);

    return { btn, badge, value };
});

const signBtn = document.createElement("button");
signBtn.type = "button";
signBtn.className = "key key-action key-sign";
signBtn.dataset.step = "1";
signBtn.textContent = "+1 Mode";
signBtn.addEventListener("click", () => {
    billStep = billStep === 1 ? -1 : 1;
    signBtn.dataset.step = String(billStep);
    signBtn.textContent = billStep === 1 ? "+1 Mode" : "−1 Mode";
    updateStatus();
});

const clearBillBtn = document.createElement("button");
clearBillBtn.type = "button";
clearBillBtn.className = "key key-action";
clearBillBtn.textContent = "C";
clearBillBtn.addEventListener("click", () => handleAction("clear"));

const switchBackBtn = document.createElement("button");
switchBackBtn.type = "button";
switchBackBtn.className = "key key-primary";
switchBackBtn.textContent = "Digits";
switchBackBtn.addEventListener("click", () => setPadLayout("digits"));

keypadBillsEl.append(signBtn, clearBillBtn, switchBackBtn);

function setPadLayout(nextLayout) {
    padLayout = nextLayout;
    const isBills = padLayout === "bills";
    padDigitsBtn.setAttribute("aria-pressed", String(!isBills));
    padBillsBtn.setAttribute("aria-pressed", String(isBills));
    keypadDigitsEl.hidden = isBills;
    keypadBillsEl.hidden = !isBills;
    updateStatus();
}

function selectDenom(idx) {
    activeIndex = (idx + sortedDenoms.length) % sortedDenoms.length;
    overwriteNext = true;
    billKeyEls.forEach((item, i) => {
    item.btn.dataset.active = String(i === activeIndex);
    });
    renderCountView();
    updateStatus();
}

function tapDenomKey(idx) {
    const value = sortedDenoms[idx];
    if (mode === "count") {
    activeIndex = idx;
    overwriteNext = true;
    counts[idx] = Math.max(0, Math.min(999999999, counts[idx] + billStep));
    billKeyEls.forEach((item, i) => {
        item.btn.dataset.active = String(i === activeIndex);
    });
    renderCountView();
    } else {
    breakAmount = Math.max(0, Math.min(999999999, breakAmount + billStep * value));
    renderBreakView();
    }
}

function updateStatus() {
    if (padLayout === "bills") {
    activeTargetEl.textContent = billStep === 1 ? "Tap bill to add" : "Tap bill to subtract";
    return;
    }

    if (mode === "count") {
    activeTargetEl.textContent = `Editing ${formatAmount(sortedDenoms[activeIndex])}`;
    nextBtn.textContent = "Next ›";
    nextBtn.disabled = false;
    } else {
    activeTargetEl.textContent = "Editing target";
    nextBtn.textContent = "Done";
    nextBtn.disabled = true;
    }
}

function renderCountView() {
    let total = 0;
    let totalBills = 0;
    sortedDenoms.forEach((value, i) => {
    total += counts[i] * value;
    totalBills += counts[i];
    });

    const activeVal = sortedDenoms[activeIndex];
    const activeCount = counts[activeIndex];
    cashReceivedInput.value = String(total);
    totalEl.textContent = formatAmount(total);
    countMetaEl.textContent = `${totalBills.toLocaleString("en-US")} ${totalBills === 1 ? "bill" : "bills"} total`;
    activeReadoutEl.innerHTML = `<strong>${formatAmount(activeVal)}</strong> × ${activeCount.toLocaleString("en-US")} <span>= ${formatAmount(activeVal * activeCount)}</span>`;
    updateBillBadges();
}

function breakdownCash(amount) {
    let remaining = amount;
    const items = [];
    for (const value of sortedDenoms) {
    const count = Math.floor(remaining / value);
    if (count > 0) {
        items.push({ value, count });
        remaining -= count * value;
    }
    }
    return { items, remainder: remaining };
}

function renderBreakView() {
    cashReceivedInput.value = String(breakAmount);
    targetDisplayEl.textContent = formatAmount(breakAmount);
    const { items, remainder } = breakdownCash(breakAmount);
    resultsEl.innerHTML = "";

    if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "note";
    empty.textContent = `Enter an amount above ${formatAmount(0)} to break down.`;
    resultsEl.appendChild(empty);
    } else {
    items.forEach(({ value, count }) => {
        const item = document.createElement("div");
        item.className = "breakdown-item";
        item.innerHTML = `<span><strong>${count} ×</strong> ${formatAmount(value)}</span><span>${formatAmount(count * value)}</span>`;
        resultsEl.appendChild(item);
    });

    if (remainder > 0) {
        const leftover = document.createElement("p");
        leftover.className = "note";
        leftover.textContent = `Unmatched remainder: ${formatAmount(remainder)}`;
        resultsEl.appendChild(leftover);
    }
    }

    updateBillBadges(items);
}

function updateBillBadges(breakItems = null) {
    if (mode === "count") {
    billKeyEls.forEach(({ badge }, i) => {
        badge.textContent = `×${counts[i].toLocaleString("en-US")}`;
    });
    } else {
    const lookup = new Map((breakItems || breakdownCash(breakAmount).items).map((x) => [x.value, x.count]));
    billKeyEls.forEach(({ badge, value }) => {
        badge.textContent = `×${(lookup.get(value) || 0).toLocaleString("en-US")}`;
    });
    }
}

function getCurrentValue() {
    return mode === "count" ? counts[activeIndex] : breakAmount;
}

function setCurrentValue(nextVal) {
    const clamped = Math.max(0, Math.min(999999999, Math.floor(nextVal)));
    if (mode === "count") {
    counts[activeIndex] = clamped;
    renderCountView();
    } else {
    breakAmount = clamped;
    renderBreakView();
    }
}

function appendDigits(digitStr) {
    const base = overwriteNext ? "" : String(getCurrentValue() || "");
    const combined = (base + digitStr).slice(0, MAX_DIGITS);
    overwriteNext = false;
    setCurrentValue(Number(combined) || 0);
}

function handleAction(action) {
    if (action === "clear") {
    overwriteNext = true;
    setCurrentValue(0);
    } else if (action === "backspace") {
    const str = String(getCurrentValue());
    overwriteNext = false;
    setCurrentValue(str.length > 1 ? Number(str.slice(0, -1)) : 0);
    } else if (action === "inc") {
    overwriteNext = false;
    setCurrentValue(getCurrentValue() + 1);
    } else if (action === "next" && mode === "count") {
    selectDenom(activeIndex + 1);
    }
}

// Listeners
document.getElementById("prev-denom").addEventListener("click", () => selectDenom(activeIndex - 1));
document.getElementById("next-denom").addEventListener("click", () => selectDenom(activeIndex + 1));
padDigitsBtn.addEventListener("click", () => setPadLayout("digits"));
padBillsBtn.addEventListener("click", () => setPadLayout("bills"));

keypadDigitsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.digit) appendDigits(btn.dataset.digit);
    if (btn.dataset.action) handleAction(btn.dataset.action);
});

document.getElementById("reset-all").addEventListener("click", () => {
    counts.fill(0);
    selectDenom(0);
});

cashNumpadEl.addEventListener("keydown", (e) => {
    if (!(e.target instanceof Element) || !e.target.closest(".keypad")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) {
    e.preventDefault();
    appendDigits(e.key);
    } else if (e.key === "Backspace") {
    e.preventDefault();
    handleAction("backspace");
    } else if (e.key === "Escape" || e.key.toLowerCase() === "c") {
    e.preventDefault();
    handleAction("clear");
    } else if (e.key === "Enter" || e.key === "ArrowRight" || e.key === "ArrowDown") {
    if (mode === "count") {
        e.preventDefault();
        selectDenom(activeIndex + 1);
    }
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    if (mode === "count") {
        e.preventDefault();
        selectDenom(activeIndex - 1);
    }
    }
});

const tabs = [
    { id: "count", tab: document.getElementById("tab-count"), panel: document.getElementById("panel-count") },
    { id: "break", tab: document.getElementById("tab-break"), panel: document.getElementById("panel-break") },
];

tabs.forEach(({ id, tab }) => {
    tab.addEventListener("click", () => {
    mode = id;
    overwriteNext = true;
    tabs.forEach((entry) => {
        const active = entry.id === mode;
        entry.tab.setAttribute("aria-selected", String(active));
        entry.panel.hidden = !active;
    });
    updateBillBadges();
    updateStatus();
    });
});

renderCountView();
renderBreakView();
updateStatus();
