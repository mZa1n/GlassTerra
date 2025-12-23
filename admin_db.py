# admin_gui.py
# Простая админ-панель на PyQt5 для управления товарами Glassterra

import sys
from PyQt5.QtWidgets import (
    QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout,
    QPushButton, QTableWidget, QTableWidgetItem, QLabel, QLineEdit,
    QComboBox, QCheckBox, QMessageBox, QFormLayout, QDialog, QGroupBox
)
from PyQt5.QtCore import Qt
from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean, Text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Модели
class Base(DeclarativeBase):
    pass

class Product(Base):
    __tablename__ = 'products'
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    old_price = Column(Float)
    rating = Column(Float)
    image = Column(Text)  # путь вида images/products/...
    description = Column(Text)
    in_stock = Column(Boolean, default=True)
    category = Column(String)
    is_new = Column(Boolean, default=False)

# Подключение к базе
engine = create_engine('sqlite:///db.sqlite', connect_args={"check_same_thread": False})
Session = sessionmaker(bind=engine)
Base.metadata.create_all(engine)

# Основное окно
class AdminWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Админ-панель Glassterra")
        self.resize(1100, 700)

        self.central_widget = QWidget()
        self.setCentralWidget(self.central_widget)
        self.layout = QVBoxLayout(self.central_widget)

        # Заголовок
        title = QLabel("Управление товарами")
        title.setAlignment(Qt.AlignCenter)
        title.setStyleSheet("font-size: 20px; font-weight: bold; margin: 10px;")
        self.layout.addWidget(title)

        # Кнопки управления
        btn_layout = QHBoxLayout()
        self.btn_add = QPushButton("Добавить товар")
        self.btn_edit = QPushButton("Изменить товар")
        self.btn_delete = QPushButton("Удалить товар")
        self.btn_refresh = QPushButton("Обновить список")

        for btn in (self.btn_add, self.btn_edit, self.btn_delete, self.btn_refresh):
            btn.setFixedHeight(40)
            btn_layout.addWidget(btn)

        self.layout.addLayout(btn_layout)

        # Таблица товаров
        self.table = QTableWidget()
        self.table.setColumnCount(9)
        self.table.setHorizontalHeaderLabels([
            "ID", "Название", "Цена", "Старая цена", "Рейтинг",
            "Новинка", "В наличии", "Категория", "Путь к изображению"
        ])
        self.table.horizontalHeader().setStretchLastSection(True)
        self.table.setSelectionBehavior(QTableWidget.SelectRows)
        self.layout.addWidget(self.table)

        # Подключение кнопок
        self.btn_add.clicked.connect(self.add_product)
        self.btn_edit.clicked.connect(self.edit_product)
        self.btn_delete.clicked.connect(self.delete_product)
        self.btn_refresh.clicked.connect(self.load_products)

        # Загрузка данных при запуске
        self.load_products()

    def load_products(self):
        session = Session()
        products = session.query(Product).all()
        session.close()

        self.table.setRowCount(len(products))
        for row, p in enumerate(products):
            self.table.setItem(row, 0, QTableWidgetItem(str(p.id)))
            self.table.setItem(row, 1, QTableWidgetItem(p.name))
            self.table.setItem(row, 2, QTableWidgetItem(str(p.price)))
            self.table.setItem(row, 3, QTableWidgetItem(str(p.old_price) if p.old_price else ""))
            self.table.setItem(row, 4, QTableWidgetItem(str(p.rating) if p.rating else ""))
            self.table.setItem(row, 5, QTableWidgetItem("Да" if p.is_new else "Нет"))
            self.table.setItem(row, 6, QTableWidgetItem("Да" if p.in_stock else "Нет"))
            self.table.setItem(row, 7, QTableWidgetItem(p.category or ""))
            self.table.setItem(row, 8, QTableWidgetItem(p.image or ""))

        self.table.resizeColumnsToContents()

    def get_selected_id(self):
        selected = self.table.selectedItems()
        if not selected:
            QMessageBox.warning(self, "Ошибка", "Выберите товар в таблице!")
            return None
        row = selected[0].row()
        id_item = self.table.item(row, 0)
        return int(id_item.text())

    def add_product(self):
        dialog = ProductDialog(self)
        if dialog.exec_():
            self.load_products()

    def edit_product(self):
        product_id = self.get_selected_id()
        if not product_id:
            return
        dialog = ProductDialog(self, product_id=product_id)
        if dialog.exec_():
            self.load_products()

    def delete_product(self):
        product_id = self.get_selected_id()
        if not product_id:
            return

        reply = QMessageBox.question(self, "Удаление", "Удалить выбранный товар?",
                                     QMessageBox.Yes | QMessageBox.No)
        if reply == QMessageBox.Yes:
            session = Session()
            product = session.query(Product).get(product_id)
            if product:
                session.delete(product)
                session.commit()
            session.close()
            self.load_products()

# Диалог добавления/редактирования товара
class ProductDialog(QDialog):
    def __init__(self, parent=None, product_id=None):
        super().__init__(parent)
        self.product_id = product_id
        self.setWindowTitle("Добавить товар" if not product_id else "Изменить товар")
        self.resize(500, 600)

        layout = QVBoxLayout(self)

        form = QFormLayout()

        self.name_edit = QLineEdit()
        self.price_edit = QLineEdit()
        self.old_price_edit = QLineEdit()
        self.rating_edit = QLineEdit()
        self.image_edit = QLineEdit()
        self.description_edit = QLineEdit()
        self.category_combo = QComboBox()
        self.is_new_check = QCheckBox()
        self.in_stock_check = QCheckBox()

        # Заполняем категории (можно расширить)
        categories = [
            "", "ПОСУДА ИЗ СТЕКЛА И СТЕКЛОКЕРАМИКИ", "ПОСУДА ИЗ ФАРФОРА, КЕРАМИКИ",
            "КУХОННЫЕ ИЗДЕЛИЯ ИЗ СИЛИКОНА, БАМБУКА, ДЕРЕВА", "НОВИНКИ"
        ]
        self.category_combo.addItems(categories)

        self.in_stock_check.setChecked(True)

        form.addRow("Название:", self.name_edit)
        form.addRow("Цена:", self.price_edit)
        form.addRow("Старая цена:", self.old_price_edit)
        form.addRow("Рейтинг:", self.rating_edit)
        form.addRow("Путь к изображению:", self.image_edit)
        form.addRow("Описание:", self.description_edit)
        form.addRow("Категория:", self.category_combo)
        form.addRow("Новинка:", self.is_new_check)
        form.addRow("В наличии:", self.in_stock_check)

        layout.addLayout(form)

        btn_box = QHBoxLayout()
        save_btn = QPushButton("Сохранить")
        cancel_btn = QPushButton("Отмена")
        save_btn.clicked.connect(self.save_product)
        cancel_btn.clicked.connect(self.reject)

        btn_box.addWidget(save_btn)
        btn_box.addWidget(cancel_btn)
        layout.addLayout(btn_box)

        # Если редактирование — загружаем данные
        if product_id:
            session = Session()
            product = session.query(Product).get(product_id)
            session.close()
            if product:
                self.name_edit.setText(product.name)
                self.price_edit.setText(str(product.price))
                self.old_price_edit.setText(str(product.old_price) if product.old_price else "")
                self.rating_edit.setText(str(product.rating) if product.rating else "")
                self.image_edit.setText(product.image or "")
                self.description_edit.setText(product.description or "")
                self.category_combo.setCurrentText(product.category or "")
                self.is_new_check.setChecked(product.is_new)
                self.in_stock_check.setChecked(product.in_stock)

    def save_product(self):
        name = self.name_edit.text().strip()
        if not name:
            QMessageBox.warning(self, "Ошибка", "Название обязательно!")
            return

        try:
            price = float(self.price_edit.text())
        except:
            QMessageBox.warning(self, "Ошибка", "Некорректная цена!")
            return

        old_price_text = self.old_price_edit.text().strip()
        old_price = float(old_price_text) if old_price_text else None

        rating_text = self.rating_edit.text().strip()
        rating = float(rating_text) if rating_text else None

        session = Session()
        if self.product_id:
            product = session.query(Product).get(self.product_id)
        else:
            product = Product()

        product.name = name
        product.price = price
        product.old_price = old_price
        product.rating = rating
        product.image = self.image_edit.text().strip() or None
        product.description = self.description_edit.text().strip() or None
        product.category = self.category_combo.currentText() or None
        product.is_new = self.is_new_check.isChecked()
        product.in_stock = self.in_stock_check.isChecked()

        if not self.product_id:
            session.add(product)

        session.commit()
        session.close()
        self.accept()

# Запуск приложения
if __name__ == '__main__':
    app = QApplication(sys.argv)
    window = AdminWindow()
    window.show()
    sys.exit(app.exec_())