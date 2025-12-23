let products = [];
let currentSearchQuery = ''; // Для хранения текущего поискового запроса

const state = {
  currentPage: 'home',
  currentCategory: null,
  cart: JSON.parse(localStorage.getItem('cart') || '[]'),
  favorites: JSON.parse(localStorage.getItem('favorites') || '[]'),
  comparison: JSON.parse(localStorage.getItem('comparison') || '[]'),
  user: JSON.parse(localStorage.getItem('user') || 'null'),
};

const categories = [
  { name: "НОВИНКИ", hasSub: false },
  { name: "\"ТОВАРЫ К ПРАЗДНИКАМ\"", hasSub: false },
  { name: "БЫТОВАЯ ТЕХНИКА", hasSub: true, sub: ["Кухонная техника", "Для дома", "Личная гигиена"] },
  { name: "ГАЛАНТЕРЕЯ", hasSub: false },
  { name: "ИЗДЕЛИЯ ИЗ ПЛАСТМАССЫ", hasSub: true, sub: ["Контейнеры", "Ведра", "Ящики"] },
  { name: "ИНТЕРЬЕР", hasSub: false },
  { name: "КУХОННЫЕ ИЗДЕЛИЯ ИЗ СИЛИКОНА, БАМБУКА, ДЕРЕВА, ПЛАСТМАССЫ", hasSub: true, sub: ["Формы для выпечки", "Доски", "Лопатки"] },
  { name: "ПОСУДА И КУХОННЫЕ ПРИНАДЛЕЖНОСТИ ИЗ МЕТАЛЛА", hasSub: true, sub: ["Кастрюли", "Сковороды", "Ножи"] },
  { name: "ПОСУДА ИЗ СТЕКЛА И СТЕКЛОКЕРАМИКИ", hasSub: true, sub: ["Тарелки", "Стаканы", "Бокалы"] },
  { name: "ПОСУДА ИЗ ФАРФОРА, КЕРАМИКИ", hasSub: true, sub: ["Сервизы", "Чашки", "Блюдца"] },
];

function toast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function save() {
  localStorage.setItem('cart', JSON.stringify(state.cart));
  localStorage.setItem('favorites', JSON.stringify(state.favorites));
  localStorage.setItem('comparison', JSON.stringify(state.comparison));
  localStorage.setItem('user', JSON.stringify(state.user));
  updateCounters();
  updateProfileBtn();
}

function updateCounters() {
  document.getElementById('cart-count').textContent = state.cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById('comparison-count').textContent = state.comparison.length;
}

function updateProfileBtn() {
  const btn = document.getElementById('profile-btn');
  if (state.user) {
    btn.innerHTML = `<i class="fas fa-user"></i><span>${state.user.name}</span>`;
    btn.onclick = () => {
      state.currentPage = 'profile';
      renderPage();
    };
  } else {
    btn.innerHTML = `<i class="fas fa-user"></i><span id="user-name">Вход</span>`;
    btn.onclick = () => {
      state.currentPage = 'auth';
      renderPage();
    };
  }
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.toggle('hidden', !['home', 'catalog'].includes(state.currentPage));
}

function renderSidebar() {
  let html = ''; // Кнопка "Показать всё >" полностью удалена

  categories.forEach(cat => {
    if (cat.hasSub) {
      html += `
        <div class="accordion-item">
          <button class="accordion-header accordion-toggle" data-category="${cat.name}">
            <span>${cat.name}</span>
            <span class="toggle-icon">+</span>
          </button>
          <div class="accordion-content">
            ${cat.sub.map(sub => `<div class="sub-item" data-category="${sub}">${sub}</div>`).join('')}
          </div>
        </div>
      `;
    } else {
      html += `<button class="accordion-header category-link" data-category="${cat.name}">${cat.name}</button>`;
    }
  });

  document.getElementById('categories-nav').innerHTML = html;
  document.getElementById('mobile-categories').innerHTML = html;

  // Аккордеоны
  document.querySelectorAll('.accordion-toggle').forEach(header => {
    const content = header.parentElement.querySelector('.accordion-content');
    header.addEventListener('click', (e) => {
      e.stopPropagation();
      const icon = header.querySelector('.toggle-icon');
      header.classList.toggle('active');
      content.classList.toggle('open');
      icon.textContent = header.classList.contains('active') ? '×' : '+';
    });
  });

  // Категории и подкатегории
  document.querySelectorAll('.category-link, .sub-item').forEach(item => {
    item.addEventListener('click', () => {
      state.currentPage = 'catalog';
      state.currentCategory = item.dataset.category;
      currentSearchQuery = '';
      renderPage();
    });
  });
}

function getFilteredProducts() {
  let filtered = products;

  if (currentSearchQuery) {
    const lowerQuery = currentSearchQuery.toLowerCase();
    filtered = products.filter(p =>
      p.name.toLowerCase().includes(lowerQuery) ||
      (p.description && p.description.toLowerCase().includes(lowerQuery))
    );
  } else if (state.currentCategory) {
    const lowerCat = state.currentCategory.toLowerCase();
    filtered = products.filter(p => p.category && p.category.toLowerCase().includes(lowerCat));
  }

  return filtered;
}

function countProductsByKeyword(keyword) {
  if (!keyword) return 0;
  const lowerKeyword = keyword.toLowerCase();
  return products.filter(p => p.category && p.category.toLowerCase().includes(lowerKeyword)).length;
}

function renderCategoryCard(title, keyword, img) {
  const count = countProductsByKeyword(keyword);
  return `
    <div class="category-card clickable-category" data-keyword="${keyword}">
      <img src="${img}" alt="${title}">
      <div class="category-info">
        <h3>${title}</h3>
        <p>${count} товаров</p>
        <a href="#" class="category-link-btn">Смотреть товары →</a>
      </div>
    </div>
  `;
}

function renderProductCard(p, isClickable = false) {
  const fav = state.favorites.includes(p.id);
  const comp = state.comparison.includes(p.id);
  const clickableClass = isClickable ? 'clickable-card' : '';
  return `
    <div class="card ${clickableClass}" data-id="${p.id}" ${isClickable ? `data-category="${p.category || ''}"` : ''}>
      <img src="${p.image}" alt="${p.name}">
      ${p.isNew ? '<div class="new-badge">Новинка</div>' : ''}
      <div class="actions">
        <button class="favorite-btn ${fav ? 'active' : ''}"><i class="fas fa-heart"></i></button>
        <button class="compare-btn ${comp ? 'active' : ''}"><i class="fas fa-exchange-alt"></i></button>
      </div>
      <div class="card-info">
        <div class="rating">${'★'.repeat(Math.floor(p.rating || 0))} (${p.rating || 0})</div>
        <h3>${p.name}</h3>
        <div class="price">${p.price} ₽ ${p.oldPrice ? `<span class="old-price">${p.oldPrice} ₽</span>` : ''}</div>
        <button class="add-to-cart">В корзину</button>
      </div>
    </div>
  `;
}

function renderCart() {
  if (state.cart.length === 0) {
    return '<h2 class="section-title">Корзина пуста</h2>';
  }

  const total = state.cart.reduce((sum, item) => {
    const p = products.find(pr => pr.id === item.id);
    return sum + (p ? p.price * item.quantity : 0);
  }, 0);

  let html = `
    <h2 class="section-title">Корзина</h2>
    <div class="cart-items">
  `;

  state.cart.forEach(item => {
    const p = products.find(pr => pr.id === item.id);
    if (!p) return;

    html += `
      <div class="cart-item">
        <img src="${p.image}" alt="${p.name}">
        <div class="cart-item-info">
          <h3>${p.name}</h3>
          <div class="cart-item-price">${p.price} ₽</div>
          <p>${p.description}</p>
        </div>
        <div class="cart-item-controls">
          <button class="qty-btn" data-id="${item.id}" data-action="minus">-</button>
          <span class="quantity">${item.quantity}</span>
          <button class="qty-btn" data-id="${item.id}" data-action="plus">+</button>
          <button class="remove-btn" data-id="${item.id}">Удалить</button>
        </div>
      </div>
    `;
  });

  html += `
    </div>
    <div class="cart-total">Итого: ${total} ₽ (доставка бесплатно)</div>
    <button class="checkout-btn">Оформить заказ</button>
  `;

  return html;
}

function renderComparison() {
  if (state.comparison.length === 0) {
    return '<h2 class="section-title">Сравнение пусто</h2>';
  }

  const items = state.comparison.map(id => products.find(p => p.id === id)).filter(Boolean);

  return `
    <h2 class="section-title">Сравнение товаров</h2>
    <div class="comparison-wrapper">
      <div class="comparison-header">
        <div></div>
        ${items.map(item => `
          <div class="comparison-header-item">
            <img src="${item.image}" alt="${item.name}">
            <h3>${item.name}</h3>
            <button class="comparison-remove-btn" data-id="${item.id}">Удалить</button>
          </div>
        `).join('')}
      </div>

      <div class="comparison-row">
        <div class="comparison-row-label">Цена</div>
        <div class="comparison-row-values">
          ${items.map(item => `<div class="comparison-row-value">${item.price} ₽ ${item.oldPrice ? `<del>${item.oldPrice} ₽</del>` : ''}</div>`).join('')}
        </div>
      </div>

      <div class="comparison-row">
        <div class="comparison-row-label">Рейтинг</div>
        <div class="comparison-row-values">
          ${items.map(item => `<div class="comparison-row-value">${item.rating || 0} / 5</div>`).join('')}
        </div>
      </div>

      <div class="comparison-row">
        <div class="comparison-row-label">Наличие</div>
        <div class="comparison-row-values">
          ${items.map(item => `<div class="comparison-row-value" style="color: ${item.inStock ? '#10b981' : '#ef4444'};">${item.inStock ? 'В наличии' : 'Нет в наличии'}</div>`).join('')}
        </div>
      </div>

      <div class="comparison-row">
        <div class="comparison-row-label">Описание</div>
        <div class="comparison-row-values">
          ${items.map(item => `<div class="comparison-row-value">${item.description}</div>`).join('')}
        </div>
      </div>

      <div class="comparison-actions">
        ${items.map(item => `<button class="add-to-cart">В корзину</button>`).join('')}
      </div>
    </div>
  `;
}

function renderAuthPage() {
  const main = document.getElementById('main-content');
  const template = document.getElementById('auth-page-template').content.cloneNode(true);
  main.innerHTML = '';
  main.appendChild(template);

  document.getElementById('to-register').addEventListener('click', () => {
    document.getElementById('login-section').classList.remove('active');
    document.getElementById('register-section').classList.add('active');
  });

  document.getElementById('to-login').addEventListener('click', () => {
    document.getElementById('register-section').classList.remove('active');
    document.getElementById('login-section').classList.add('active');
  });

  document.getElementById('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        state.user = data.user;
        save();
        state.currentPage = 'home';
        renderPage();
        toast(`Добро пожаловать, ${data.user.name}!`, 'success');
      } else {
        document.getElementById('login-error').textContent = data.error;
      }
    } catch {
      document.getElementById('login-error').textContent = 'Ошибка сервера';
    }
  });

  document.getElementById('register-form').addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const phone = document.getElementById('reg-phone').value;
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, confirm })
      });
      const data = await res.json();
      if (data.success) {
        state.user = data.user;
        save();
        state.currentPage = 'home';
        renderPage();
        toast(`Регистрация успешна, ${data.user.name}!`, 'success');
      } else {
        document.getElementById('reg-error').textContent = data.error;
      }
    } catch {
      document.getElementById('reg-error').textContent = 'Ошибка сервера';
    }
  });
}

function renderProfile() {
  const main = document.getElementById('main-content');
  if (!state.user) {
    const template = document.getElementById('guest-template').content.cloneNode(true);
    template.querySelector('.guest-btn').addEventListener('click', () => {
      state.currentPage = 'auth';
      renderPage();
    });
    main.innerHTML = '';
    main.appendChild(template);
    return;
  }

  const template = document.getElementById('profile-template').content.cloneNode(true);
  template.querySelector('#profile-name').textContent = state.user.name;
  template.querySelector('#profile-email').textContent = state.user.email;
  template.querySelector('#profile-email-card').textContent = state.user.email;
  template.querySelector('#profile-phone').textContent = state.user.phone || 'Не указан';
  template.querySelector('#profile-address').textContent = state.user.address || 'Не указан';

  template.querySelector('#logout-btn').addEventListener('click', () => {
    state.user = null;
    save();
    toast('Вы вышли из аккаунта');
    state.currentPage = 'home';
    renderPage();
  });

  template.querySelector('.edit-profile-btn').addEventListener('click', () => {
    state.currentPage = 'edit-profile';
    renderPage();
  });

  template.querySelector('.action-card:nth-child(1)').addEventListener('click', () => {
    state.currentPage = 'orders';
    renderPage();
  });

  template.querySelector('.action-card:nth-child(2)').addEventListener('click', () => {
    state.currentPage = 'favorites';
    renderPage();
  });

  template.querySelector('.action-card:nth-child(3)').addEventListener('click', () => {
    state.currentPage = 'settings';
    renderPage();
  });

  main.innerHTML = '';
  main.appendChild(template);
}

function renderPage() {
  const main = document.getElementById('main-content');
  toggleSidebar();

  if (state.currentPage === 'home') {
    main.innerHTML = `
      <h2 class="section-title">Популярные категории</h2>
      <div class="category-grid">
        ${renderCategoryCard('Стаканы и бокалы', 'СТЕКЛА', 'https://images.unsplash.com/photo-1565256080583-df488fd02195?w=600')}
        ${renderCategoryCard('Стопки', 'СТЕКЛА', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600')}
        ${renderCategoryCard('Тарелки', 'ФАРФОРА', 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600')}
        ${renderCategoryCard('Кружки и чашки', 'КЕРАМИКИ', 'https://images.unsplash.com/photo-1517256064527-1c795c2d57f8?w=600')}
      </div>
      <h2 class="section-title">Популярные товары</h2>
      <div class="grid">
        ${products.slice(0, 8).map(p => renderProductCard(p, true)).join('')}
      </div>
    `;
  } else if (state.currentPage === 'catalog') {
    const filtered = getFilteredProducts();
    main.innerHTML = `
      <h2 class="section-title">
        ${currentSearchQuery ? `Поиск: "${currentSearchQuery}"` : 'Каталог'}${state.currentCategory ? ` — ${state.currentCategory}` : ''}
      </h2>
      ${filtered.length ? `<div class="grid">${filtered.map(p => renderProductCard(p)).join('')}</div>` : '<p style="text-align: center; color: #64748b;">Товары не найдены</p>'}
    `;
  } else if (state.currentPage === 'cart') {
    main.innerHTML = renderCart();
  } else if (state.currentPage === 'comparison') {
    main.innerHTML = renderComparison();
  } else if (state.currentPage === 'auth') {
    renderAuthPage();
  } else if (state.currentPage === 'profile') {
    renderProfile();
  } else if (state.currentPage === 'edit-profile') {
    const template = document.getElementById('edit-profile-template').content.cloneNode(true);
    main.innerHTML = '';
    main.appendChild(template);

    const backBtn = document.createElement('button');
    backBtn.className = 'back-btn';
    backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Назад';
    backBtn.onclick = () => {
      state.currentPage = 'profile';
      renderPage();
    };
    main.insertBefore(backBtn, main.firstChild);

    document.getElementById('edit-name').value = state.user.name;
    document.getElementById('edit-email').value = state.user.email;
    document.getElementById('edit-phone').value = state.user.phone || '';
    document.getElementById('edit-address').value = state.user.address || '';

    document.getElementById('edit-profile-form').addEventListener('submit', e => {
      e.preventDefault();
      state.user.name = document.getElementById('edit-name').value;
      state.user.email = document.getElementById('edit-email').value;
      state.user.phone = document.getElementById('edit-phone').value;
      state.user.address = document.getElementById('edit-address').value;

      save();
      toast('Профиль обновлён!', 'success');
      state.currentPage = 'profile';
      renderPage();
    });

    document.getElementById('cancel-edit').addEventListener('click', () => {
      state.currentPage = 'profile';
      renderPage();
    });
  } else if (state.currentPage === 'orders') {
    const template = document.getElementById('orders-template').content.cloneNode(true);
    main.innerHTML = '';
    main.appendChild(template);

    const backBtn = document.createElement('button');
    backBtn.className = 'back-btn';
    backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Назад';
    backBtn.onclick = () => {
      state.currentPage = 'profile';
      renderPage();
    };
    main.insertBefore(backBtn, main.firstChild);
  } else if (state.currentPage === 'favorites') {
    const template = document.getElementById('favorites-template').content.cloneNode(true);
    main.innerHTML = '';
    main.appendChild(template);

    const backBtn = document.createElement('button');
    backBtn.className = 'back-btn';
    backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Назад';
    backBtn.onclick = () => {
      state.currentPage = 'profile';
      renderPage();
    };
    main.insertBefore(backBtn, main.firstChild);

    const grid = document.getElementById('favorites-grid');
    const empty = document.getElementById('favorites-empty');

    if (state.favorites.length === 0 || products.length === 0) {
      empty.style.display = 'block';
    } else {
      const favProducts = products.filter(p => state.favorites.includes(p.id));
      if (favProducts.length === 0) {
        empty.style.display = 'block';
      } else {
        grid.innerHTML = favProducts.map(p => renderProductCard(p)).join('');
      }
    }
  } else if (state.currentPage === 'settings') {
    const template = document.getElementById('settings-template').content.cloneNode(true);
    main.innerHTML = '';
    main.appendChild(template);

    const backBtn = document.createElement('button');
    backBtn.className = 'back-btn';
    backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Назад';
    backBtn.onclick = () => {
      state.currentPage = 'profile';
      renderPage();
    };
    main.insertBefore(backBtn, main.firstChild);
  } else if (state.currentPage === 'news') {
    main.innerHTML = `
      <div class="text-page">
        <h2>Новости</h2>
        <div class="news-page">
          <div class="news-item">
            <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600" alt="Новость">
            <div class="news-content">
              <h3>Новая коллекция стеклянной посуды 2025</h3>
              <div class="news-date">15 декабря 2025</div>
              <div class="news-text">
                Мы рады представить новую коллекцию хрустальной посуды ручной работы из Гусь-Хрустального.
                Более 50 новых моделей стаканов, бокалов и ваз с уникальным дизайном.
              </div>
            </div>
          </div>

          <div class="news-item">
            <img src="https://images.unsplash.com/photo-1517256064527-1c795c2d57f8?w=600" alt="Акция">
            <div class="news-content">
              <h3>Новогодняя акция: скидки до 30%</h3>
              <div class="news-date">10 декабря 2025</div>
              <div class="news-text">
                Только до конца декабря — скидки на весь ассортимент керамической посуды и наборов для сервировки стола.
                Идеальный подарок к Новому году!
              </div>
            </div>
          </div>

          <div class="news-item">
            <img src="https://images.unsplash.com/photo-1571936814116-212d8c8f2f3f?w=600" alt="Поступление">
            <div class="news-content">
              <h3>Поступление заварочных чайников</h3>
              <div class="news-date">5 декабря 2025</div>
              <div class="news-text">
                Новое поступление стеклянных заварочных чайников с ситечком. Объёмы от 0.5 до 1.5 литра.
                Термостойкое стекло, удобная ручка.
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (state.currentPage === 'new-arrivals') {
    const newProducts = products.filter(p => p.isNew);
    main.innerHTML = `
      <div class="text-page">
        <h2>Новые поступления</h2>
        ${newProducts.length > 0 ?
          `<div class="new-arrivals-page">
            <div class="grid">${newProducts.map(p => renderProductCard(p)).join('')}</div>
          </div>`
          :
          `<p style="text-align: center; color: #64748b; margin-top: 3rem;">
            <i class="fas fa-gift" style="font-size: 5rem; color: #cbd5e1;"></i><br>
            Новых поступлений пока нет
          </p>`
        }
      </div>
    `;
  } else if (state.currentPage === 'delivery') {
    main.innerHTML = `
      <div class="text-page">
        <h2>Доставка и оплата</h2>
        <h3>Условия доставки</h3>
        <p>Мы доставляем заказы по всей России и странам СНГ.</p>
        <ul>
          <li><strong>Бесплатная доставка</strong> при заказе от 5000 ₽</li>
          <li>При заказе до 5000 ₽ стоимость доставки рассчитывается индивидуально</li>
          <li>Срок доставки: 3–14 дней в зависимости от региона</li>
        </ul>

        <h3>Способы доставки</h3>
        <p>Вы можете выбрать любой удобный для вас способ:</p>
        <ul>
          <li>СДЭК</li>
          <li>Boxberry</li>
          <li>Почта России</li>
          <li>Деловые Линии (для крупногабаритных товаров)</li>
          <li>Самовывоз из пункта выдачи в г. Гусь-Хрустальный</li>
        </ul>

        <h3>Оплата</h3>
        <p>Оплата производится онлайн при оформлении заказа:</p>
        <ul>
          <li>Банковские карты (Visa, MasterCard, Мир)</li>
          <li>СБП (Система быстрых платежей)</li>
          <li>При получении (наложенный платёж — только Почта России)</li>
        </ul>

        <p>Все товары тщательно упаковываются, чтобы избежать повреждений при транспортировке.</p>
      </div>
    `;
  } else if (state.currentPage === 'contacts') {
    main.innerHTML = `
      <div class="text-page">
        <h2>Контакты</h2>
        <div class="contacts-info">
          <p><strong>Адрес:</strong><br>
          г. Гусь-Хрустальный, ул. Рудницкой, д. 10</p>

          <p><strong>Телефон:</strong><br>
          +7 (999) 123-45-67</p>

          <p><strong>Email:</strong><br>
          info@glassterra.ru</p>

          <p><strong>Режим работы:</strong><br>
          Пн–Пт: 9:00–18:00<br>
          Сб–Вс: выходной</p>

          <div class="social-links-page">
            <a href="#" title="ВКонтакте"><i class="fab fa-vk"></i></a>
            <a href="#" title="Telegram"><i class="fab fa-telegram-plane"></i></a>
            <a href="#" title="WhatsApp"><i class="fab fa-whatsapp"></i></a>
          </div>
        </div>
      </div>
    `;
  } else if (state.currentPage === 'about') {
    main.innerHTML = `
      <div class="text-page">
        <h2>О компании</h2>
        <p><strong>Glassterra</strong> — интернет-магазин посуды и товаров для дома из города Гусь-Хрустальный — столицы российского хрусталя.</p>

        <p>Мы сотрудничаем напрямую с местными производителями, поэтому предлагаем:</p>
        <ul>
          <li>Оригинальную стеклянную и хрустальную посуду ручной работы</li>
          <li>Керамику и фарфор высокого качества</li>
          <li>Современные кухонные аксессуары и товары для интерьера</li>
          <li>Конкурентные цены без посредников</li>
        </ul>

        <p>Наш ассортимент насчитывает более 10 000 товаров — от классических стаканов и наборов до эксклюзивных коллекций.</p>

        <p>Мы гордимся традициями гусевского стеклоделия и стремимся сделать качественную посуду доступной для каждого дома.</p>

        <p>Спасибо, что выбираете Glassterra!</p>
      </div>
    `;
  } else {
    main.innerHTML = `<h2 class="section-title">${state.currentPage}</h2><p>Страница в разработке...</p>`;
  }

  // === ФИКС РАСТЯЖКИ: принудительный пересчёт размеров после изменения структуры страницы ===
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
  }, 100);
}

// === ПОИСК И ПОДСКАЗКИ ===

function searchProducts(query) {
  if (!query.trim()) return [];
  const lowerQuery = query.toLowerCase();
  return products.filter(p =>
    p.name.toLowerCase().includes(lowerQuery) ||
    (p.description && p.description.toLowerCase().includes(lowerQuery))
  ).slice(0, 6);
}

function showSuggestions(results, query) {
  const suggestions = document.getElementById('search-suggestions');
  if (results.length === 0) {
    suggestions.innerHTML = '<div class="no-results">Ничего не найдено</div>';
  } else {
    suggestions.innerHTML = results.map(p => `
      <div class="suggestion-item" data-id="${p.id}">
        <img src="${p.image}" alt="${p.name}">
        <div class="suggestion-info">
          <h4>${highlightMatch(p.name, query)}</h4>
          <p>${p.price} ₽</p>
        </div>
      </div>
    `).join('');
  }
  suggestions.style.display = 'block';
}

function highlightMatch(text, query) {
  if (!query) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<strong>$1</strong>');
}

// Обработчик кликов
document.addEventListener('click', e => {
  const searchContainer = document.querySelector('.search-big');
  const suggestions = document.getElementById('search-suggestions');
  if (searchContainer && !searchContainer.contains(e.target)) {
    suggestions.style.display = 'none';
  }

  const categoryCard = e.target.closest('.clickable-category');
  if (categoryCard) {
    e.preventDefault();
    const keyword = categoryCard.dataset.keyword;
    if (keyword) {
      state.currentPage = 'catalog';
      state.currentCategory = keyword;
      currentSearchQuery = '';
      renderPage();
    }
    return;
  }

  const productCard = e.target.closest('.clickable-card');
  if (productCard) {
    if (e.target.closest('.add-to-cart') || e.target.closest('.favorite-btn') || e.target.closest('.compare-btn')) {
      return;
    }
    const category = productCard.dataset.category;
    if (category) {
      state.currentPage = 'catalog';
      state.currentCategory = category;
      currentSearchQuery = '';
      renderPage();
    }
    return;
  }

  if (e.target.matches('[data-page]') || e.target.closest('[data-page]')) {
    state.currentPage = e.target.closest('[data-page]').dataset.page;
    state.currentCategory = null;
    currentSearchQuery = '';
    renderPage();
  }

  if (e.target.matches('.add-to-cart')) {
    const card = e.target.closest('.card');
    if (card) {
      const id = +card.dataset.id;
      const p = products.find(pr => pr.id === id);
      if (!p || !p.inStock) {
        toast('Товар отсутствует на складе', 'error');
        return;
      }
      const existing = state.cart.find(i => i.id === id);
      if (existing) existing.quantity++;
      else state.cart.push({ id, price: p.price, quantity: 1 });
      save();
      toast('Товар добавлен в корзину!', 'success');
    }
  }

  if (e.target.matches('.favorite-btn')) {
    const id = +e.target.closest('.card').dataset.id;
    if (state.favorites.includes(id)) {
      state.favorites = state.favorites.filter(f => f !== id);
      toast('Удалено из избранного');
    } else {
      state.favorites.push(id);
      toast('Добавлено в избранное', 'success');
    }
    save();
    renderPage();
  }

  if (e.target.matches('.compare-btn')) {
    const id = +e.target.closest('.card').dataset.id;
    if (state.comparison.includes(id)) {
      state.comparison = state.comparison.filter(c => c !== id);
      toast('Товар удалён из сравнения');
    } else {
      if (state.comparison.length >= 4) {
        toast('Максимум 4 товара для сравнения', 'error');
        return;
      }
      state.comparison.push(id);
      toast('Товар добавлен в сравнение', 'success');
    }
    save();
    renderPage();
  }

  if (e.target.matches('.comparison-remove-btn')) {
    const id = +e.target.dataset.id;
    state.comparison = state.comparison.filter(i => i !== id);
    save();
    renderPage();
    toast('Товар удалён из сравнения');
  }

  if (e.target.matches('.qty-btn')) {
    const id = +e.target.dataset.id;
    const action = e.target.dataset.action;
    const item = state.cart.find(i => i.id === id);
    if (action === 'plus') item.quantity++;
    if (action === 'minus' && item.quantity > 1) item.quantity--;
    save();
    renderPage();
  }

  if (e.target.matches('.remove-btn')) {
    const id = +e.target.dataset.id;
    state.cart = state.cart.filter(i => i.id !== id);
    save();
    renderPage();
    toast('Товар удалён из корзины');
  }

  if (e.target.matches('#mobile-menu-btn')) {
    document.getElementById('mobile-sidebar').classList.add('open');
    document.getElementById('mobile-overlay').classList.remove('hidden');
  }
  if (e.target.matches('#close-sidebar') || e.target.matches('#mobile-overlay')) {
    document.getElementById('mobile-sidebar').classList.remove('open');
    document.getElementById('mobile-overlay').classList.add('hidden');
  }
});

// Поиск
document.getElementById('search-input').addEventListener('input', e => {
  const query = e.target.value.trim();
  currentSearchQuery = query;

  const suggestions = document.getElementById('search-suggestions');

  if (query.length < 2) {
    suggestions.style.display = 'none';
    return;
  }

  const results = searchProducts(query);
  showSuggestions(results, query);
});

document.getElementById('search-input').addEventListener('keypress', e => {
  if (e.key === 'Enter') {
    const query = e.target.value.trim();
    if (query) {
      currentSearchQuery = query;
      state.currentPage = 'catalog';
      renderPage();
      document.getElementById('search-suggestions').style.display = 'none';
    }
  }
});

document.getElementById('search-suggestions').addEventListener('click', e => {
  const item = e.target.closest('.suggestion-item');
  if (item) {
    const id = +item.dataset.id;
    state.currentPage = 'catalog';
    renderPage();

    setTimeout(() => {
      const card = document.querySelector(`.card[data-id="${id}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.boxShadow = '0 0 0 5px #3b82f6';
        card.style.transition = 'box-shadow 0.3s';
        setTimeout(() => card.style.boxShadow = '', 2000);
      }
    }, 300);

    document.getElementById('search-input').value = '';
    document.getElementById('search-suggestions').style.display = 'none';
  }
});

document.getElementById('search-btn').addEventListener('click', () => {
  const query = document.getElementById('search-input').value.trim();
  if (query) {
    currentSearchQuery = query;
    state.currentPage = 'catalog';
    renderPage();
    document.getElementById('search-suggestions').style.display = 'none';
  }
});

async function loadProducts() {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Ошибка сервера');
    products = await response.json();
    renderPage();
  } catch (err) {
    console.error(err);
    toast('Не удалось загрузить товары', 'error');
    renderPage();
  }
}

renderSidebar();
loadProducts();
updateCounters();
updateProfileBtn();
setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
  }, 100);