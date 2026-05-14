````markdown
# VitalSync

VitalSync is a full-stack health management platform that helps patients, doctors, and administrators manage healthcare workflows in one place.

## Project Overview

The system includes three role-based portals:

- **Patient Portal**: medication tracking, appointment booking, vitals monitoring, symptom checking, lab results, prescriptions, and health records.
- **Doctor Portal**: appointment management, patient records, prescriptions, lab result annotations, availability, and analytics.
- **Admin Portal**: doctor verification, approval/rejection, platform oversight, and notifications.

## Technologies Used

### Frontend
- React 18
- TypeScript
- Vite
- Axios

### Backend
- Node.js
- Express.js
- TypeScript
- JWT Authentication
- Nodemailer
- Twilio
- Multer
- PDFKit
- node-cron

## Main Features

- User registration and login
- JWT authentication
- Email OTP two-factor authentication for doctors
- Doctor verification and admin approval system
- Medication tracking
- Appointment booking
- Vitals monitoring
- Prescription creation and PDF download
- Lab result upload and doctor annotation
- In-app notifications
- Email and WhatsApp notification support
- Audit log tracking

## How to Run the Project

### Backend

```bash
cd backend
npm install
npm run dev
````

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Demo Accounts

### Patient

Email: `elena@vitalsync.health`
Password: `pass`

### Doctor

Email: `doctor@vitalsync.health`
Password: `pass`

### Admin

Email: `admin@vitalsync.health`
Password: `admin123`

## Notes

This project was developed as a full-stack web application for academic purposes. Environment files such as `.env` and dependency folders such as `node_modules` are not included in the repository for security and best practices.

