FROM node:18-slim

# Install Python and system dependencies
RUN apt-get update && apt-get install -y python3 python3-pip && rm -rf /var/lib/apt/lists/*

# Install Python ML packages
RUN pip3 install --break-system-packages pandas numpy scikit-learn mysql-connector-python joblib

WORKDIR /app

# Copy package lock and install backend packages
COPY backend/package*.json ./backend/
RUN cd backend && npm install

# Copy backend code and ML scripts to maintain relative paths
COPY backend/ ./backend/
COPY ml/ ./ml/

# Expose the API server port
EXPOSE 5000

# Start Express server from the backend subdirectory
WORKDIR /app/backend
CMD ["npm", "start"]
