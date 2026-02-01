document.addEventListener('DOMContentLoaded', function() {
    const bookDataUrl = '/book.json';
    let allBooksData = [];
    let currentData = null;
    
    loadBooks();
    
    document.addEventListener('click', function(e) {
        const btnElement = e.target.closest('[data-btn]');
        
        if (btnElement) {
            e.preventDefault();
            
            if (currentData) {
                // ВАЖНО: Сначала обновляем DOM с теми же данными
                insertBookList(currentData.bookList);
                insertPopularBooks(currentData.popularBooks);
                // Затем перемешиваем
                organizeBooks(currentData);
            }
        }
    });
    
    async function loadBooks() {
        try {
            const response = await fetch(bookDataUrl);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            currentData = data;
            
            allBooksData = [
                { ...data.featuredBook, category: 'featured' },
                ...data.popularBooks.map(book => ({ ...book, category: 'popular' })),
                ...data.bookList.map(book => ({ ...book, category: 'list' }))
            ];
            
            insertFeaturedBook(data.featuredBook);
            insertPopularBooks(data.popularBooks);
            insertBookList(data.bookList);
            organizeBooks(data);
            
        } catch (error) {
            console.error('Error loading books:', error);
        }
    }
    
    // Остальные функции остаются без изменений
    function insertFeaturedBook(book) {
        const featuredContainer = document.querySelector('.card[data-sort="1"]');
        if (!featuredContainer) {
            console.warn('Featured book container not found');
            return;
        }
        
        const img = featuredContainer.querySelector('.book-cover');
        if (img) img.src = book.coverImage;
        
        const title = featuredContainer.querySelector('.book-title');
        if (title) title.textContent = book.title;
        
        const author = featuredContainer.querySelector('.book-author');
        if (author) author.textContent = book.author;
        
        const description = featuredContainer.querySelector('.book-description');
        if (description) description.textContent = book.description;
    }
    
    function insertPopularBooks(books) {
        const popularContainer = document.querySelector('.book__popular.book-popular');
        if (!popularContainer) {
            console.warn('Popular books container not found');
            return;
        }
        
        popularContainer.innerHTML = '';
        
        books.forEach(book => {
            const sortValue = book.sort || '';
            const bookHTML = `
                <a href="#" class="book-popular__item" data-sort="${sortValue}" data-id="${book.id}">
                    <div class="book-popular__img">
                        <img src="${book.coverImage}" alt="${book.title}">
                    </div>
                    <div class="card-body">
                        <h2 class="card-title">${book.title}</h2>
                        <h3 class="card-suptitle">${book.author}</h3>
                        <p class="card-text card-text_truncate-2">${book.description}</p>
                    </div>
                </a>
            `;
            popularContainer.innerHTML += bookHTML;
        });
    }
    
    function insertBookList(books) {
        const bookListContainer = document.querySelector('.book-list__inner');
        if (!bookListContainer) {
            console.warn('Book list container not found');
            return;
        }
        
        bookListContainer.innerHTML = '';
        
        books.forEach(book => {
            const sortValue = book.sort || '';
            const bookHTML = `
                <div class="card book-list__card" data-sort="${sortValue}" data-id="${book.id}">
                    <a class="book-list__link" href="#">
                        <div class="card-bg book-list__bg">
                            <div class="card-img book-list__img">
                                <img src="${book.coverImage}" alt="${book.title}">
                            </div>
                        </div>
                        <div class="card-body book-list__body">
                            <h2 class="card-title">${book.title}</h2>
                            <h3 class="card-suptitle">${book.author}</h3>
                            <p class="card-text">${book.description}</p>
                        </div>
                    </a>
                    <a href="#" class="card-btn">читать полностью</a>
                </div>
            `;
            bookListContainer.innerHTML += bookHTML;
        });
    }
    
    function organizeBooks(data) {
        // Перемешиваем популярные книги
        const popularContainer = document.querySelector('[data-sort-container="2"]');
        if (popularContainer && popularContainer.children.length > 0) {
            const elements = Array.from(popularContainer.children);
            
            // Fisher-Yates shuffle
            for (let i = elements.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [elements[i], elements[j]] = [elements[j], elements[i]];
            }
            
            popularContainer.innerHTML = '';
            elements.forEach(el => popularContainer.appendChild(el));
        }
        
        // Перемешиваем список книг с сохранением логики для элемента с sort="6"
        const bookListContainer = document.querySelector('.book-list__inner');
        if (bookListContainer) {
            const allElements = Array.from(bookListContainer.children);
            const sort6Element = allElements.find(el => el.getAttribute('data-sort') === '6');
            
            if (sort6Element) {
                const otherElements = allElements.filter(el => el !== sort6Element);
                
                if (otherElements.length >= 2) {
                    const storageKey = 'bookOrderHistory';
                    let previousOrder = localStorage.getItem(storageKey);
                    
                    let shuffledOthers;
                    
                    if (otherElements.length === 2) {
                        const [el1, el2] = otherElements;
                        
                        if (previousOrder) {
                            const lastOrder = JSON.parse(previousOrder);
                            const currentOrder = [el1.getAttribute('data-id') || '1', el2.getAttribute('data-id') || '2'];
                            
                            if (JSON.stringify(lastOrder) === JSON.stringify(currentOrder)) {
                                shuffledOthers = [el2, el1];
                            } else {
                                shuffledOthers = [el1, el2];
                            }
                        } else {
                            shuffledOthers = Math.random() > 0.5 ? [el1, el2] : [el2, el1];
                        }
                        
                        const newOrderIds = shuffledOthers.map(el => el.getAttribute('data-id') || 
                            (shuffledOthers.indexOf(el) + 1).toString());
                        localStorage.setItem(storageKey, JSON.stringify(newOrderIds));
                        
                    } else {
                        // Для более чем 2 элементов используем обычное перемешивание
                        shuffledOthers = otherElements.sort(() => Math.random() - 0.5);
                    }
                    
                    // Собираем новый порядок: первый элемент, потом элемент с sort="6", потом остальные
                    const newOrder = [];
                    newOrder.push(shuffledOthers[0]);
                    newOrder.push(sort6Element);
                    
                    for (let i = 1; i < shuffledOthers.length; i++) {
                        newOrder.push(shuffledOthers[i]);
                    }
                    
                    bookListContainer.innerHTML = '';
                    newOrder.forEach(el => bookListContainer.appendChild(el));
                }
            }
        }

        // Удаляем пустые data-sort атрибуты
        document.querySelectorAll('[data-sort=""]').forEach(el => {
            el.removeAttribute('data-sort');
        });
    }
});