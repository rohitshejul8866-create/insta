# Contributing to Insta Clone

Thank you for your interest in contributing to Insta Clone! 🎉

## Getting Started

1. **Fork the repository**
2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/insta-clone.git
   cd insta-clone
   ```

3. **Install dependencies**
   ```bash
   yarn install
   ```

4. **Set up environment**
   ```bash
   cp apps/backend/.env.example apps/backend/.env
   cp apps/mobile/.env.example apps/mobile/.env
   ```

5. **Start development environment**
   ```bash
   yarn docker:up
   yarn db:generate
   yarn db:migrate
   ```

## Development Workflow

1. **Create a new branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Write clean, maintainable code
   - Follow the existing code style
   - Add tests for new features
   - Update documentation as needed

3. **Test your changes**
   ```bash
   # Backend tests
   yarn backend:test
   
   # Mobile type checking
   cd apps/mobile && npx tsc --noEmit
   ```

4. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add amazing feature"
   ```

   Use conventional commit messages:
   - `feat:` New feature
   - `fix:` Bug fix
   - `docs:` Documentation changes
   - `style:` Code style changes (formatting, etc.)
   - `refactor:` Code refactoring
   - `test:` Adding or updating tests
   - `chore:` Maintenance tasks

5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Open a Pull Request**
   - Go to the original repository
   - Click "New Pull Request"
   - Select your branch
   - Fill in the PR template
   - Wait for review

## Code Style

- **Backend (NestJS)**: Follow NestJS best practices
- **Frontend (React Native)**: Use functional components and hooks
- **TypeScript**: Maintain strict type safety
- **Prettier**: Run `yarn format` before committing
- **ESLint**: Run `yarn lint` to check for issues

## Testing Guidelines

- Write unit tests for new features
- Ensure all tests pass before submitting PR
- Aim for at least 80% code coverage
- Test edge cases and error scenarios

## Pull Request Guidelines

- Keep PRs focused and small
- Link related issues
- Update documentation
- Add screenshots for UI changes
- Ensure CI/CD pipeline passes
- Request review from maintainers

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Help others learn and grow
- Follow community guidelines

## Questions?

Open an issue or reach out to the maintainers!

Happy coding! 🚀
