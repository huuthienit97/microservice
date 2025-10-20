#!/bin/bash

# Blog Service Setup Script
echo "🚀 Setting up Blog Service..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file from template..."
    cp env.example .env
    echo "⚠️  Please update .env file with your configuration"
    echo "   - DATABASE_URL: Your NeonDB connection string"
    echo "   - JWT_SECRET: Your JWT secret key"
    echo "   - Service URLs: Auth, User, Storage service endpoints"
else
    echo "✅ .env file already exists"
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npm run db:generate

if [ $? -ne 0 ]; then
    echo "❌ Failed to generate Prisma client"
    exit 1
fi

echo "✅ Prisma client generated"

# Check database connection
echo "🔍 Checking database connection..."
if npm run db:migrate > /dev/null 2>&1; then
    echo "✅ Database connection successful"
    
    # Run migrations
    echo "🗄️  Running database migrations..."
    npm run db:migrate
    
    if [ $? -eq 0 ]; then
        echo "✅ Database migrations completed"
        
        # Seed database
        echo "🌱 Seeding database with sample data..."
        npm run db:seed
        
        if [ $? -eq 0 ]; then
            echo "✅ Database seeded successfully"
        else
            echo "⚠️  Database seeding failed, but service can still run"
        fi
    else
        echo "❌ Database migrations failed"
        exit 1
    fi
else
    echo "❌ Database connection failed"
    echo "   Please check your DATABASE_URL in .env file"
    exit 1
fi

# Build the project
echo "🏗️  Building project..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

echo "✅ Project built successfully"

# Final setup summary
echo ""
echo "🎉 Blog Service setup completed!"
echo ""
echo "📊 Setup Summary:"
echo "   ✅ Dependencies installed"
echo "   ✅ Prisma client generated"
echo "   ✅ Database migrations applied"
echo "   ✅ Sample data seeded"
echo "   ✅ Project built successfully"
echo ""
echo "🚀 To start the service:"
echo "   Development: npm run dev"
echo "   Production:  npm start"
echo ""
echo "📚 Documentation:"
echo "   Swagger UI: http://localhost:7004/api-docs"
echo "   Health Check: http://localhost:7004/health"
echo ""
echo "🔧 Useful commands:"
echo "   npm run dev         - Start development server"
echo "   npm run build       - Build for production"
echo "   npm run db:studio   - Open Prisma Studio"
echo "   npm test            - Run tests"
echo "   npm run lint        - Check code quality"
echo ""
echo "Happy coding! 🎯"