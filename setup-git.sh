#!/bin/bash

# Setup Git commit message template
echo "Setting up Git commit message template..."
git config commit.template .gitmessage

echo "✅ Git hooks and commit template configured successfully!"
echo ""
echo "Available commands:"
echo "  npm run commit    - Use commitizen for guided commits"
echo "  npm run release   - Generate changelog and create release"
echo ""
echo "Commit message format:"
echo "  <type>(<scope>): <subject>"
echo ""
echo "Example:"
echo "  feat(auth): add JWT token validation"
echo "  fix(media): resolve file upload issue"
echo "  docs(readme): update installation instructions"