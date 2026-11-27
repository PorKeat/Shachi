# Implementation Guidelines

These rules apply to every change, whether made by a contributor or a coding agent.

## Before You Code

1. Read the existing project structure before making changes.
2. Review the architecture and the relevant feature specification.
3. Do not duplicate existing services or utilities.

## Code Rules

4. Do not put business logic inside UI components or command handlers.
5. Use TypeScript strict mode.
6. Avoid `any`; use explicit types and interfaces.
7. Use Rust for backend operations and system-level functionality.
8. Keep frontend and backend responsibilities clearly separated.
9. Use dependency injection or explicit service interfaces where appropriate.
10. Handle errors explicitly and provide useful error messages.
11. Never hardcode credentials, secrets, or environment-specific values.
12. Do not introduce unnecessary dependencies.
13. Keep modules small, maintainable, and independently testable.
14. Follow Tauri security and permission best practices.
15. Optimize application startup time and memory consumption.
16. Never implement placeholder functionality while presenting it as complete.

## Before You Finish

17. Add unit tests for business logic and integration tests for external connections.
18. Update documentation when changing architecture or public interfaces.
19. Run type checking, linting, and relevant tests.

## Definition of Done

A feature is complete only when:

- Its implementation matches the intended specification.
- Error handling and cleanup are implemented.
- Security requirements are satisfied.
- Relevant tests pass.
- No existing functionality is broken.
- Documentation is updated.
- Performance is acceptable.
- No unnecessary permissions or dependencies are introduced.

## Related

- [Architecture](architecture.md)
- [Security](security.md)
- [Roadmap](roadmap.md)
