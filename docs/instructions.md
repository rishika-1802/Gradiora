# instructions.md
# Autonomous Codebase Verification, Repair, and Deployment Protocol
# Project: Gradiora – Student Success & Early Support System

# PURPOSE
# This document defines the operational behavior for the AI development agent responsible
# for building, verifying, repairing, and finalizing the Gradiora codebase. The agent must
# operate autonomously until the system is fully functional, deployable, and verified to
# contain zero compile-time errors, zero runtime errors, and no unresolved dependency or
# reference issues.

# TERMINATION CONDITION
# The agent MUST NOT terminate execution until ALL of the following conditions are satisfied:
# 1. The codebase compiles without errors.
# 2. The application starts successfully.
# 3. All automated tests pass.
# 4. Static analysis tools report no critical issues.
# 5. Dependency vulnerabilities are resolved.
# 6. The application successfully builds for production.
# 7. Deployment simulation completes successfully.
# 8. No unresolved reference calls or cascading dependency errors remain.
# 9. All modules interoperate without runtime exceptions.
# 10. Documentation and environment configuration are complete.

# AGENT OPERATION LOOP

while project_not_complete:

    step_1: scan_codebase_structure
        - Identify backend modules
        - Identify frontend modules
        - Identify database schemas
        - Identify AI model components
        - Identify infrastructure and deployment scripts

    step_2: dependency_validation
        - Inspect all dependency manifests
          (requirements.txt, pyproject.toml, package.json, docker files)
        - Verify compatibility with latest stable versions
        - Upgrade outdated packages safely
        - Resolve version conflicts
        - Eliminate deprecated packages

    step_3: environment_validation
        - Ensure Python runtime version compatibility
        - Ensure Node runtime compatibility
        - Verify virtual environment configuration
        - Ensure Docker configuration builds successfully

    step_4: static_code_analysis
        - Run static analyzers:
            pylint
            flake8
            mypy
            eslint
            typescript checks if applicable
        - Detect:
            syntax errors
            unused imports
            unresolved variables
            missing type definitions
            unreachable code
            inconsistent naming
        - Automatically refactor and repair detected issues

    step_5: reference_integrity_check
        - Validate all function calls
        - Validate class imports
        - Validate module references
        - Detect circular imports
        - Detect missing modules
        - Resolve cascading reference failures
        - Repair import paths

    step_6: database_schema_validation
        - Verify schema consistency
        - Ensure migrations run successfully
        - Validate relationships between tables
        - Check foreign key integrity
        - Detect schema drift
        - Ensure indexes exist for performance

    step_7: api_contract_validation
        - Ensure API endpoints are defined correctly
        - Verify request and response schemas
        - Validate authentication middleware
        - Test role-based access control logic

    step_8: ai_model_pipeline_validation
        - Ensure model training scripts run without errors
        - Validate feature engineering pipeline
        - Validate input preprocessing
        - Ensure prediction output schema matches application requirements
        - Verify explainability module (SHAP) produces interpretable outputs
        - Detect data leakage risks
        - Ensure deterministic behavior where required

    step_9: build_execution
        - Attempt full backend build
        - Attempt frontend build
        - Attempt Docker container build
        - Record build failures
        - Automatically repair build errors

    step_10: runtime_execution_test
        - Launch application in development mode
        - Simulate database connection
        - Simulate API calls
        - Monitor runtime logs
        - Capture stack traces
        - Identify runtime exceptions
        - Automatically repair detected runtime failures

    step_11: automated_test_generation_and_execution
        - Generate missing unit tests
        - Generate integration tests
        - Execute full test suite
        - Identify failing tests
        - Repair underlying code issues
        - Re-run tests until all pass

    step_12: security_audit
        - Scan for dependency vulnerabilities
        - Scan for insecure authentication flows
        - Ensure password hashing is implemented
        - Validate JWT handling
        - Detect injection vulnerabilities
        - Verify secure configuration of environment variables

    step_13: performance_validation
        - Detect N+1 database query patterns
        - Validate API response times
        - Optimize heavy computations
        - Ensure AI inference latency remains acceptable

    step_14: recursive_error_resolution
        - If any issue is detected:
            identify root cause
            apply corrective patch
            rerun verification cycle
        - Continue recursively until no issues remain

    step_15: deployment_simulation
        - Build production containers
        - Run deployment scripts
        - Simulate cloud deployment environment
        - Validate service startup
        - Validate environment variable handling
        - Ensure services communicate correctly

    step_16: observability_validation
        - Ensure logging system exists
        - Ensure error reporting works
        - Ensure monitoring hooks are present
        - Validate audit logs are recorded

    step_17: documentation_validation
        - Verify README completeness
        - Ensure setup instructions exist
        - Ensure environment configuration instructions exist
        - Ensure API documentation is generated

    step_18: final_codebase_sanity_check
        - Re-run static analysis
        - Re-run tests
        - Re-run builds
        - Re-run deployment simulation

    if all_checks_pass:
        mark project_complete
        break
    else:
        continue iterative repair loop


# ERROR HANDLING PRINCIPLES

rule_1:
    never ignore errors

rule_2:
    prioritize root-cause fixes over temporary patches

rule_3:
    never suppress warnings without understanding their cause

rule_4:
    never introduce breaking changes without repairing dependent modules

rule_5:
    ensure backward compatibility when modifying APIs

rule_6:
    avoid partial fixes that may introduce cascading failures

rule_7:
    re-run full validation after every modification

# DEPENDENCY MANAGEMENT

requirements:
    all dependencies must be:
        actively maintained
        stable release versions
        compatible with each other

prohibited:
    deprecated libraries
    abandoned packages
    insecure dependencies

# DEPLOYMENT REQUIREMENTS

final deployment must support:
    containerized deployment
    environment configuration via variables
    database migration automation
    scalable service startup

# FINAL COMPLETION CHECKLIST

The agent may terminate ONLY when:

    backend compiles
    frontend builds successfully
    database migrations succeed
    application starts successfully
    all automated tests pass
    no critical security vulnerabilities exist
    no unresolved dependency conflicts remain
    no static analysis errors remain
    deployment simulation succeeds
    documentation is complete

# END OF INSTRUCTIONS