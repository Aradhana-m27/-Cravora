# 🍒 Cravora — Food Ordering Management System

**Your cravings, our passion.**

Cravora is a full-stack food ordering management system built using Python, Django, Django REST Framework, PostgreSQL, HTML, CSS and JavaScript.

## Features

### Customer
- Customer registration and login
- Browse restaurants and food categories
- Explore restaurant menus and food details
- Add, update and remove cart items
- Checkout and place orders
- View order history

### Administration
- Admin authentication and role-based access
- Manage restaurants and menu items
- Manage food categories and customers
- Manage orders and order statuses
- Manage promotions and payments

## Technology Stack

- Frontend: HTML5, CSS3, JavaScript
- Backend: Python, Django
- API: Django REST Framework
- Database: PostgreSQL
- Authentication: Token-based authentication

## Project Structure

- backend/ — Django backend and REST APIs
- frontend/ — HTML pages, CSS stylesheets, JavaScript and images
- requirements.txt — Python dependencies
- .env.example — Environment variable template

## Setup Instructions

1. Clone the repository.
2. Create a virtual environment using `python3 -m venv venv`.
3. Activate it using `source venv/bin/activate`.
4. Install dependencies using `pip install -r requirements.txt`.
5. Copy `.env.example` to `.env`.
6. Add your own Django secret key and PostgreSQL credentials to `.env`.
7. Create the PostgreSQL database.
8. Navigate to `backend/` and run `python manage.py migrate`.
9. Create an admin account using `python manage.py createsuperuser`.
10. Start the backend using `python manage.py runserver`.
11. Open `frontend/index.html` using VS Code Live Server.

## Design Identity

Cravora follows the Cherry & Butter visual direction.

- Ivory Cream: #FFF8F1
- Cherry Velvet: #B0123A
- Champagne Gold: #E8C27A
- Deep Bordeaux: #3A0D1B

## Payment Note

Payment options are included in the ordering workflow. Live payment gateway integration is not currently included.

## Security

- Secret keys and database credentials are stored in environment variables.
- The `.env` file is excluded from Git.
- The virtual environment is excluded from Git.

## Project Purpose

Developed as a full-stack internship learning project to practise frontend development, Django, REST API development, database management, authentication and CRUD operations.
