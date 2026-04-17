#!/bin/bash
#
# Interactive Supabase Auth Setup Helper
# This script helps you choose how to handle authentication
#

set -e

echo "🔐 FlightRiskRadar - Supabase Auth Setup"
echo "========================================"
echo ""

# Load environment variables
if [ -f .env.local ]; then
    export $(cat .env.local | grep -v '^#' | grep '=' | xargs) 2>/dev/null || true
fi

# Check current status
HAS_SUPABASE_URL=false
HAS_ANON_KEY=false

if [ -n "$NEXT_PUBLIC_SUPABASE_URL" ]; then
    HAS_SUPABASE_URL=true
fi

if [ -n "$NEXT_PUBLIC_SUPABASE_ANON_KEY" ]; then
    HAS_ANON_KEY=true
fi

echo "📊 Current Status:"
echo "   Supabase URL: $([ "$HAS_SUPABASE_URL" = true ] && echo '✅ Configured' || echo '❌ Missing')"
echo "   Anon Key: $([ "$HAS_ANON_KEY" = true ] && echo '✅ Configured' || echo '❌ Missing')"
echo ""

# Test if tables exist
if [ "$HAS_SUPABASE_URL" = true ] && [ "$HAS_ANON_KEY" = true ]; then
    echo "🧪 Testing Supabase connection..."
    echo ""
    
    node scripts/test-supabase.mjs 2>&1 | tee /tmp/supabase-test.log
    TEST_EXIT_CODE=${PIPESTATUS[0]}
    
    echo ""
    
    if [ $TEST_EXIT_CODE -eq 0 ]; then
        echo "✅ Supabase is fully configured and working!"
        echo ""
        echo "🎉 You're all set! Authentication should work."
        echo ""
        echo "Test login:"
        echo "  Email: demo@flightriskradar.com"
        echo "  Password: demo1234"
        echo ""
        echo "Or visit: http://localhost:3000/login"
        exit 0
    else
        echo "⚠️  Supabase connection succeeded but tables don't exist."
        echo ""
    fi
else
    echo "⚠️  Supabase not configured in .env.local"
    echo ""
fi

# Offer choices
echo "What would you like to do?"
echo ""
echo "  1) Create Supabase tables (proper fix - 2 minutes)"
echo "  2) Disable auth temporarily (demo mode - 30 seconds)"
echo "  3) Show setup guide (detailed instructions)"
echo "  4) Exit (I'll do it manually)"
echo ""
read -p "Choose (1-4): " choice

case $choice in
    1)
        echo ""
        echo "📝 Creating Supabase Tables"
        echo "============================"
        echo ""
        echo "I can't automatically run SQL in Supabase (requires admin access)."
        echo "But I can guide you through it:"
        echo ""
        echo "1. Open this URL in your browser:"
        echo "   https://rqgsnueqtbtsynvqbtml.supabase.co/project/_/sql"
        echo ""
        echo "2. Copy the SQL from: supabase-schema.sql"
        echo ""
        echo "3. Paste it into the SQL editor and click 'Run'"
        echo ""
        echo "4. Come back here and press Enter when done..."
        read -p ""
        
        echo ""
        echo "🧪 Testing again..."
        node scripts/test-supabase.mjs
        
        if [ $? -eq 0 ]; then
            echo ""
            echo "🎉 Success! Supabase auth is now working!"
            echo ""
            echo "Test it: curl -s http://localhost:3000/api/auth/login -X POST -H 'Content-Type: application/json' -d '{\"email\":\"demo@flightriskradar.com\",\"password\":\"demo1234\"}'"
        else
            echo ""
            echo "⚠️  Still having issues. Check SUPABASE_AUTH_SETUP.md for troubleshooting."
        fi
        ;;
        
    2)
        echo ""
        echo "🔓 Disabling Auth (Demo Mode)"
        echo "============================="
        echo ""
        echo "Commenting out Supabase configuration..."
        
        # Backup .env.local
        cp .env.local .env.local.backup
        
        # Comment out Supabase lines
        sed -i 's/^NEXT_PUBLIC_SUPABASE_URL=/# NEXT_PUBLIC_SUPABASE_URL=/' .env.local
        sed -i 's/^NEXT_PUBLIC_SUPABASE_ANON_KEY=/# NEXT_PUBLIC_SUPABASE_ANON_KEY=/' .env.local
        
        echo "✅ Supabase configuration disabled"
        echo ""
        echo "⚠️  Backup saved to: .env.local.backup"
        echo ""
        echo "Now restart the server:"
        echo "  pkill -f 'next dev' && npm run dev"
        echo ""
        echo "The middleware will now allow demo access without authentication."
        echo ""
        echo "To re-enable Supabase later:"
        echo "  mv .env.local.backup .env.local"
        ;;
        
    3)
        echo ""
        cat SUPABASE_AUTH_SETUP.md
        ;;
        
    4)
        echo ""
        echo "👍 No problem!"
        echo ""
        echo "For manual setup, see: SUPABASE_AUTH_SETUP.md"
        echo ""
        exit 0
        ;;
        
    *)
        echo ""
        echo "❌ Invalid choice. Exiting."
        exit 1
        ;;
esac
