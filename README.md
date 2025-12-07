# Umingle Video Chat Application

A complete video chat application with real peer-to-peer connections using WebRTC.

## Project Structure

```
umingle/
├── public/                 # Frontend files
│   ├── index.html          # Main page
│   ├── styles.css          # Styling
│   ├── script.js           # Client-side logic with WebRTC
│   └── admin.html          # Admin dashboard
├── server.js               # Node.js signaling server
├── package.json            # Dependencies
└── README.md               # This file
```

## Prerequisites

- Node.js v14 or higher
- npm (comes with Node.js)

## Installation

1. Extract the package
2. Navigate to the project folder:
   ```
   cd umingle
   ```
3. Install dependencies:
   ```
   npm install
   ```

## Running the Application

1. Start the server:
   ```
   npm start
   ```
2. Open your browser to `http://localhost:3000`
3. For multiple users, open additional browser tabs or different browsers

## Deployment to Production

### Option 1: Heroku (Free Tier)
1. Install Heroku CLI
2. Login: `heroku login`
3. Create app: `heroku create your-app-name`
4. Deploy: 
   ```
   git init
   git add .
   git commit -m "Initial commit"
   heroku git:remote -a your-app-name
   git push heroku master
   ```

### Option 2: Render (Free Tier)
1. Create a new Web Service
2. Connect your GitHub repository
3. Set build command to: `npm install`
4. Set start command to: `node server.js`

### Option 3: Any VPS with Node.js
1. Upload all files to your server
2. Install Node.js
3. Run `npm install`
4. Run `npm start`
5. Set up reverse proxy (nginx/apache) for production

## How It Works

1. **Frontend**: HTML, CSS, JavaScript with WebRTC
2. **Backend**: Node.js + Socket.IO signaling server
3. **Connections**: Peer-to-peer WebRTC with server-assisted signaling
4. **Matching**: Automatic pairing of users in rooms

## Features

- Real-time video chat between users
- No signup required
- Mobile-responsive design
- Admin dashboard (admin.html) - Password: admin/admin123
- Ad spaces for monetization
- Next chat and end chat functionality

## Testing with Multiple Users

1. Open Chrome and Firefox (or Chrome and Edge)
2. Navigate both to `http://localhost:3000`
3. Click "Start Video Chat" in both browsers
4. One browser will show "Waiting for a partner"
5. The other will show "Connected to a chat partner"
6. Both users will see each other's video streams

## Troubleshooting

### Video Not Working
- Check browser permissions for camera/microphone
- Ensure HTTPS in production (WebRTC requires HTTPS)
- Check browser console for errors (F12)

### Connection Issues
- Verify both users are accessing the same server
- Check server logs for errors
- Ensure firewall allows traffic on port 3000

### Admin Dashboard
- Access at `/admin.html`
- Username: `admin`
- Password: `admin123`

## Customization

- Change colors in `public/styles.css`
- Modify matching logic in `server.js`
- Update UI elements in `public/index.html`
- Adjust WebRTC settings in `public/script.js`

## Support

For issues, check the browser console and server logs for error messages.