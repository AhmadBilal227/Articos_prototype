#!/bin/bash

# Update all occurrences of gpt-4-turbo-preview to gpt-5.2
echo "Updating all AI models to GPT-5.2..."

find ./lib -type f -name "*.ts" -exec grep -l "gpt-4-turbo-preview" {} \; | while read file; do
    echo "Updating: $file"
    sed -i '' "s/modelName: 'gpt-4-turbo-preview'/modelName: 'gpt-5.2'/g" "$file"
done

echo "Done! All models updated to GPT-5.2"