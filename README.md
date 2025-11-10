# Countdown Timer

A simple, mobile-friendly countdown timer web application built with Vite and TypeScript. Features persistent state storage so the timer value is preserved across page refreshes.

## Features

- Two preset timer options: 1 minute 30 seconds and 1 minute
- Start/Stop controls
- Visual countdown display with color warnings (yellow at 30s, red/pulsing at 10s)
- Audio beep when timer reaches zero
- LocalStorage persistence - timer state survives page refreshes
- Fully responsive design for mobile and desktop
- Dark/light mode support based on system preferences

## Development

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

This will generate production-ready files in the `dist` directory.

### Deploy to S3

```bash
npm run deploy
```

This will build the application and deploy it to the remote.saber-sport.com S3 bucket. Make sure you have AWS CLI configured with appropriate credentials before running this command.

### Preview Production Build

```bash
npm run preview
```

## Deployment to AWS S3

### Option 1: Using AWS Console

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Create an S3 bucket:**
   - Go to AWS S3 Console
   - Click "Create bucket"
   - Choose a unique bucket name (e.g., `countdown-timer-app`)
   - Select your preferred region
   - Uncheck "Block all public access" (we need public access for website hosting)
   - Acknowledge the warning about public access
   - Click "Create bucket"

3. **Enable static website hosting:**
   - Go to your bucket's "Properties" tab
   - Scroll to "Static website hosting"
   - Click "Edit"
   - Enable "Static website hosting"
   - Set Index document: `index.html`
   - Set Error document: `index.html` (for SPA routing)
   - Save changes

4. **Upload files:**
   - Go to the "Objects" tab
   - Click "Upload"
   - Drag and drop all files from the `dist` folder
   - Click "Upload"

5. **Set bucket policy for public access:**
   - Go to the "Permissions" tab
   - Click "Bucket Policy"
   - Add the following policy (replace `YOUR-BUCKET-NAME`):
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "PublicReadGetObject",
         "Effect": "Allow",
         "Principal": "*",
         "Action": "s3:GetObject",
         "Resource": "arn:aws:s3:::YOUR-BUCKET-NAME/*"
       }
     ]
   }
   ```
   - Save changes

6. **Access your website:**
   - Go back to "Properties" > "Static website hosting"
   - Copy the "Bucket website endpoint" URL
   - Your timer is now live!

### Option 2: Using AWS CLI

1. **Install AWS CLI** (if not already installed):
   ```bash
   # On macOS
   brew install awscli

   # On Windows
   # Download from: https://aws.amazon.com/cli/

   # On Linux
   curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
   unzip awscliv2.zip
   sudo ./aws/install
   ```

2. **Configure AWS credentials:**
   ```bash
   aws configure
   ```

3. **Build and deploy:**
   ```bash
   # Build the application
   npm run build

   # Create S3 bucket (choose a unique name)
   aws s3 mb s3://your-countdown-timer-bucket --region us-east-1

   # Upload files to S3
   aws s3 sync dist/ s3://your-countdown-timer-bucket --delete

   # Enable static website hosting
   aws s3 website s3://your-countdown-timer-bucket --index-document index.html --error-document index.html

   # Set bucket policy for public access
   aws s3api put-bucket-policy --bucket your-countdown-timer-bucket --policy '{
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "PublicReadGetObject",
         "Effect": "Allow",
         "Principal": "*",
         "Action": "s3:GetObject",
         "Resource": "arn:aws:s3:::your-countdown-timer-bucket/*"
       }
     ]
   }'
   ```

4. **Access your website:**
   ```
   http://your-countdown-timer-bucket.s3-website-us-east-1.amazonaws.com
   ```

### Option 3: Deploy Script

Create a `deploy.sh` script in the project root:

```bash
#!/bin/bash

# Configuration
BUCKET_NAME="your-countdown-timer-bucket"
REGION="us-east-1"

# Build the application
echo "Building application..."
npm run build

# Sync to S3
echo "Deploying to S3..."
aws s3 sync dist/ s3://$BUCKET_NAME --delete --cache-control max-age=31536000,public

# Invalidate index.html cache
aws s3 cp dist/index.html s3://$BUCKET_NAME/index.html --cache-control max-age=0,no-cache,no-store,must-revalidate

echo "Deployment complete!"
echo "Website URL: http://$BUCKET_NAME.s3-website-$REGION.amazonaws.com"
```

Make it executable and run:
```bash
chmod +x deploy.sh
./deploy.sh
```

## Using CloudFront (Optional)

For better performance and HTTPS support:

1. Create a CloudFront distribution pointing to your S3 bucket
2. Configure custom domain and SSL certificate if desired
3. Update `vite.config.ts` if deploying to a custom domain

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile browsers (iOS Safari, Chrome Mobile)
- Requires JavaScript enabled
- Uses Web Audio API for sound (widely supported)
- Uses LocalStorage for persistence (widely supported)

## License

MIT
