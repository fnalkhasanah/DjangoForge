# DjangoForge

DjangoForge is a powerful developer utility built with Next.js and Firebase Studio that allows you to generate boilerplate code for your Django projects with ease. Define your models using a simple UI, and DjangoForge will create the corresponding serializers, views (both API and template-based), admin configurations, and URL patterns.

## Features

- **Model Definition**: Easily define your Django model fields, types, and constraints.
- **Component Generation**: Select which components to generate, including:
  - `models.py`
  - `admin.py`
  - `serializers.py`
  - `api_views.py` (for Django Rest Framework)
  - `template_views.py`
  - `urls.py`
  - HTML templates for CRUD operations
- **AI-Powered Suggestions**: Get intelligent suggestions to improve your generated code.
- **Downloadable Files**: Copy individual code snippets or download the generated files.

## Getting Started

1.  **Define Your Schema**: Use the form on the left to specify the app name, model name, and fields for your Django model.
2.  **Select Components**: Choose which files you want to generate. Dependencies between components are handled automatically.
3.  **Generate & Review**: The generated code will appear on the right. You can review the code in different tabs.
4.  **Copy or Download**: Use the buttons to copy the code to your clipboard or download the files to your local machine.

## Tech Stack

- **Next.js**: The React framework for building the user interface.
- **React Hook Form** & **Zod**: For form management and validation.
- **Shadcn/ui** & **Tailwind CSS**: For UI components and styling.
- **Genkit**: For AI-powered code suggestions.
- **Firebase Studio**: The development environment for creating this application.

To get started with the app, run it and open it in your browser. The main application logic is in `src/app/page.tsx` and the core UI is in `src/components/django-forge/main-panel.tsx`.
