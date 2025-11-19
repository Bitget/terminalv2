#!/bin/bash

echo "🚀 BUILDING TERMINAL TRADER FOR PRODUCTION"
echo "=========================================="
echo ""

# Cores
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 1. Build Frontend
echo -e "${BLUE}📦 Building Frontend...${NC}"
cd /app/frontend

# Usar env de produção
export NODE_ENV=production

# Build
yarn build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Frontend build successful!${NC}"
else
    echo -e "${RED}❌ Frontend build failed!${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}✅ Build completed successfully!${NC}"
echo ""
echo "📁 Build artifacts location: /app/frontend/build/"
echo ""
echo "📋 Next steps:"
echo "  1. Copy contents of /app/frontend/build/ to your server"
echo "  2. Configure backend .env in production"
echo "  3. Setup Nginx (see DEPLOY_INSTRUCTIONS.md)"
echo "  4. Start backend: uvicorn server:app --host 0.0.0.0 --port 8001"
echo ""
echo "📖 Full instructions: /app/DEPLOY_INSTRUCTIONS.md"
