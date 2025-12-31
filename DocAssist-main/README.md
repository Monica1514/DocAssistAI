# AIDocAssist
*AI-Powered PDF Knowledge Assistant for Intelligent Document Interaction*

## Overview
AIDocAssist revolutionizes document management by providing an intelligent, chat-based interface for PDF files. It solves the challenge of extracting insights from lengthy documents through natural language queries, enabling users to navigate, search, and understand complex PDFs efficiently. This tool is particularly valuable for professionals dealing with technical documentation, legal papers, research materials, and any content-heavy PDFs, making information retrieval fast, intuitive, and AI-enhanced.

## Features
- **PDF Upload and Viewing**: Seamless upload and rendering of PDF documents with zoom and navigation controls
- **AI-Powered Chat**: Interactive conversation with documents using advanced language models for contextual answers
- **Intelligent Table of Contents**: Auto-generated TOC with clickable navigation to document sections
- **Smart Search**: Full-text search with highlighted results and page references
- **Chat History Management**: Persistent conversation sessions with the ability to start new chats
- **Responsive Design**: Optimized interface for desktop and mobile devices with dark/light theme support
- **Real-time Page Navigation**: Direct jumping to referenced pages from chat responses
- **Document State Management**: Maintains current page, zoom level, and search state across interactions

## Tech Stack
### Frontend
- React 18 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- ShadCN/UI for component library
- React Router for navigation
- TanStack Query for state management
- React PDF for document rendering

### Backend
- Node.js with Express.js
- RESTful API architecture
- File upload handling with Multer

### AI
- Gemini models for conversational AI
- Custom prompt engineering for document-specific responses

### Database/Storage
- File system storage for PDF documents
- In-memory state management for session data

### Cloud
- AWS EC2 for production deployment
- Environment-based configuration for scalability

## Architecture / Workflow
1. **Document Upload**: User uploads PDF via the web interface, stored securely on the server
2. **PDF Processing**: Frontend renders the document using React PDF library with navigation controls
3. **TOC Generation**: AI analyzes document structure to create an interactive table of contents
4. **User Query**: User asks questions through the chat interface about the document content
5. **AI Processing**: Backend sends query + document context to Gemini API for intelligent responses
6. **Response Delivery**: AI-generated answers include page references and direct navigation links
7. **State Persistence**: Chat history, current page, and user preferences are maintained across sessions
8. **Search Integration**: Full-text search capabilities with highlighted results and page jumping

## Installation
### Prerequisites
- Node.js 18+ and npm
- Git
- Gemini API account and key

### Setup Steps
1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd AIDocAssist-main
   ```

2. Install frontend dependencies:
   ```bash
   npm install
   ```

3. Install backend dependencies:
   ```bash
   cd server
   npm install
   cd ..
   ```

4. Create environment configuration file (see Environment Variables section)

## Environment Variables
Create a `.env` file in the root directory with the following variables:

```env
# Backend API URL (default for development)
VITE_BACKEND_URL=http://localhost:3001

# Gemini API Configuration (required for AI chat functionality)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL= Gemini 2.5 Flash and Gemini 2.5 Flash Lite

# Optional: Custom port for backend server
PORT=3001
```

## How to Run the Project
1. Start the backend server:
   ```bash
   cd server
   npm start
   ```

2. In a new terminal, start the frontend development server:
   ```bash
   npm run dev
   ```

3. Open your browser to `http://localhost:5173` (or the port shown in the terminal)

For production build:
```bash
npm run build
```

## Screenshots / Demo
*Demo screenshots and video walkthroughs will be added here to showcase the user interface and key features.*

## Use Cases
- **Legal Professionals**: Quickly analyze contracts and case documents with AI-assisted Q&A
- **Researchers**: Extract key findings and navigate through academic papers efficiently
- **Technical Writers**: Review documentation and get instant answers about system specifications
- **Students**: Study complex textbooks with intelligent search and explanation capabilities
- **Business Analysts**: Review reports and financial documents with contextual insights
- **Healthcare Workers**: Navigate medical records and research papers with precision

## Future Enhancements
- Multi-document comparison and cross-referencing capabilities
- Advanced PDF annotation and markup tools
- Integration with cloud storage providers (Google Drive, Dropbox)
- Voice-to-text input for hands-free document interaction
- Collaborative features for team document review
- Mobile native apps for iOS and Android
- Integration with enterprise document management systems
- Advanced analytics and usage reporting dashboard
- Support for additional document formats (DOCX, PPTX)
- Custom AI model fine-tuning for domain-specific documents

## Contributing Guidelines
We welcome contributions from the community! To contribute:

1. Fork the repository and create a feature branch
2. Follow the existing code style and TypeScript best practices
3. Write clear, concise commit messages
4. Add tests for new functionality
5. Ensure all existing tests pass
6. Submit a pull request with a detailed description of changes

Please review our code of conduct and ensure your contributions align with our engineering standards.

## License
This project is licensed under the MIT License - see the LICENSE file for details.

## Author / Credits
**AIDocAssist** was developed by a team of engineers passionate about making document interaction more intelligent and accessible. Special thanks to the open-source community for the excellent tools and libraries that made this project possible.

For questions or support, please open an issue on GitHub.
