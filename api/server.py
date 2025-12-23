from flask import Flask, jsonify, send_from_directory, request
from flask_cors import CORS
from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean, Text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__, static_folder='.')  # static_folder='.' для index.html и т.д.
CORS(app)


class Base(DeclarativeBase):
    pass


class Product(Base):
    __tablename__ = 'products'
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    old_price = Column(Float)
    rating = Column(Float)
    image = Column(Text)  # Здесь храним относительный путь, например: images/products/stakan1.jpg
    description = Column(Text)
    in_stock = Column(Boolean, default=True)
    category = Column(String)
    is_new = Column(Boolean, default=False)


class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    phone = Column(String)
    address = Column(String)


# Подключаемся к существующей базе (не пересоздаём)
engine = create_engine('sqlite:///db.sqlite', echo=False, connect_args={"check_same_thread": False})
Session = sessionmaker(bind=engine)
Base.metadata.create_all(engine)  # Создаёт таблицы только если их нет


@app.route('/api/products')
def get_products():
    session = Session()
    products = session.query(Product).all()
    result = []
    for p in products:
        # Формируем полный URL для изображения
        image_url = f"/static/{p.image}" if p.image else "/static/images/no-image.jpg"

        result.append({
            'id': p.id,
            'name': p.name,
            'price': p.price,
            'oldPrice': p.old_price,
            'rating': p.rating,
            'image': image_url,
            'description': p.description or "Описание отсутствует",
            'inStock': p.in_stock,
            'category': p.category,
            'isNew': p.is_new
        })
    session.close()
    return jsonify(result)


@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    session = Session()
    user = session.query(User).filter_by(email=email).first()
    session.close()
    if user and check_password_hash(user.password_hash, password):
        return jsonify({'success': True, 'user': {'name': user.name, 'email': user.email, 'phone': user.phone or ''}})
    return jsonify({'error': 'Неверный email или пароль'}), 401


@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    name = data.get('name')
    email = data.get('email')
    phone = data.get('phone')
    password = data.get('password')
    confirm = data.get('confirm')

    if password != confirm:
        return jsonify({'error': 'Пароли не совпадают'}), 400

    session = Session()
    if session.query(User).filter_by(email=email).first():
        session.close()
        return jsonify({'error': 'Email уже занят'}), 400

    hashed = generate_password_hash(password)
    user = User(name=name, email=email, phone=phone, password_hash=hashed)
    session.add(user)
    session.commit()
    session.close()
    return jsonify({'success': True, 'user': {'name': name, 'email': email, 'phone': phone or ''}})


# Отдача index.html
@app.route('/')
def index():
    return send_from_directory('..', 'index.html')


# Отдача всех остальных файлов (css, js и т.д.)
@app.route('/<path:path>')
def static_proxy(path):
    # Защищаем от выхода за пределы проекта
    if '..' in path or path.startswith('/'):
        return "Access denied", 403
    return send_from_directory('..', path)


# Специальный маршрут для статических файлов (включая изображения)
@app.route('/static/<path:filename>')
def static_files(filename):
    return send_from_directory('../static', filename)


if __name__ == '__main__':
    print("Сервер запущен на http://127.0.0.1:5000")
    print("Изображения доступны по /static/images/products/...")
    app.run(port=5000, debug=True)