# ============================================================
# STARTUP / PROJECT DOCUMENTATION TEMPLATE
# ============================================================
# PURPOSE
# -------
# This template defines the structure of a complete project or
# startup documentation file suitable for presentations,
# investor discussions, incubator applications, or technical
# briefings.
#
# The agent must scan the "docs/" directory and extract all
# relevant information from available documentation files.
#
# File names inside docs/ may vary and must NOT be relied upon.
# Instead, extract meaning and content contextually.
#
# The agent must synthesize information into the structured
# sections defined below.
# ============================================================



# ============================================================
# 1. PROJECT IDENTIFICATION
# ============================================================

SECTION: Project Overview

GENERATE:

    project_name
    short_tagline_or_description
    project_domain_or_category
        examples:
            software platform
            AI system
            SaaS application
            mobile application
            hardware-software system

    development_stage
        concept
        prototype
        MVP
        beta
        production

    creator_or_team_information

OBJECTIVE:

Provide a concise identity summary of the project.



# ============================================================
# 2. EXECUTIVE SUMMARY
# ============================================================

SECTION: Executive Summary

GENERATE:

    high_level_problem_description
    summary_of_proposed_solution
    intended_users
    core_value_proposition
    current_state_of_project
    long_term_vision

CONSTRAINT:

    must be readable in under one minute
    concise and clear



# ============================================================
# 3. ABSTRACT
# ============================================================

SECTION: Abstract

EXTRACT:

    conceptual_background
    project motivation
    technical overview
    expected outcomes

FORMAT:

    structured paragraph or short structured sections



# ============================================================
# 4. PROBLEM STATEMENT
# ============================================================

SECTION: Problem Statement

EXTRACT OR DERIVE:

    real_world_problem
    affected_users_or_industries
    limitations_of_existing_solutions
    consequences_of_the_problem

OPTIONAL:

    supporting facts or examples



# ============================================================
# 5. PROJECT OBJECTIVES
# ============================================================

SECTION: Objectives

GENERATE:

    primary_objective
    supporting_objectives
    measurable_goals
    expected impact



# ============================================================
# 6. PROPOSED SOLUTION
# ============================================================

SECTION: Proposed Solution

DESCRIBE:

    how the system solves the identified problem
    conceptual design of the solution
    key components of the system
    operational workflow

INCLUDE:

    high-level process explanation



# ============================================================
# 7. PRODUCT FEATURES
# ============================================================

SECTION: Key Features

FOR EACH FEATURE:

    feature_name
    description
    user_benefit
    functional_role

GROUP FEATURES INTO:

    user-facing features
    system-level features
    administrative or management features



# ============================================================
# 8. TARGET USERS
# ============================================================

SECTION: Target Users

IDENTIFY:

    primary users
    secondary users
    organizations or industries

DESCRIBE:

    use cases
    user needs addressed by the project



# ============================================================
# 9. MARKET OPPORTUNITY
# ============================================================

SECTION: Market Opportunity

DESCRIBE:

    industry sector
    potential demand
    growth potential
    adoption opportunities

OPTIONAL:

    rough market segmentation



# ============================================================
# 10. COMPETITIVE LANDSCAPE
# ============================================================

SECTION: Competitive Analysis

IDENTIFY:

    existing products or solutions

FOR EACH COMPETITOR:

    strengths
    weaknesses
    limitations

COMPARE WITH:

    advantages of the current project



# ============================================================
# 11. UNIQUE VALUE PROPOSITION
# ============================================================

SECTION: Unique Value Proposition

GENERATE:

    core innovation
    technological advantages
    usability advantages
    efficiency improvements
    security or cost benefits



# ============================================================
# 12. SYSTEM ARCHITECTURE
# ============================================================

SECTION: System Architecture

DESCRIBE:

    major system components
    logical layers of the system

TYPICAL LAYERS MAY INCLUDE:

    user interface layer
    application logic layer
    data management layer
    integration layer

EXPLAIN:

    how components interact
    high-level data flow



# ============================================================
# 13. TECHNOLOGY STACK
# ============================================================

SECTION: Technology Stack

GROUP TECHNOLOGIES INTO:

    frontend technologies
    backend technologies
    databases
    infrastructure
    frameworks
    external integrations
    APIs

OPTIONAL:

    short reasoning for technology choices



# ============================================================
# 14. PRODUCT DEVELOPMENT ROADMAP
# ============================================================

SECTION: Development Roadmap

DEFINE PHASES:

    phase_1_concept_validation
    phase_2_prototype_development
    phase_3_MVP_release
    phase_4_testing_and_iteration
    phase_5_scaling_and_deployment

FOR EACH PHASE:

    goals
    expected deliverables



# ============================================================
# 15. BUSINESS MODEL
# ============================================================

SECTION: Business Model

DESCRIBE:

    revenue streams
    pricing structure
    customer segments
    distribution methods

EXAMPLES:

    subscription model
    licensing
    enterprise contracts
    SaaS



# ============================================================
# 16. GO-TO-MARKET STRATEGY
# ============================================================

SECTION: Go-To-Market Strategy

DESCRIBE:

    launch approach
    early adopter groups
    marketing channels
    partnership opportunities
    expansion strategy



# ============================================================
# 17. RISK ANALYSIS
# ============================================================

SECTION: Risks and Mitigation

IDENTIFY:

    technical risks
    operational risks
    adoption risks
    regulatory risks

FOR EACH RISK:

    mitigation strategy



# ============================================================
# 18. CURRENT DEVELOPMENT STATUS
# ============================================================

SECTION: Current Progress

SUMMARIZE:

    completed work
    ongoing work
    upcoming development tasks

INCLUDE:

    prototype readiness
    testing status
    deployment readiness



# ============================================================
# 19. FUTURE SCOPE
# ============================================================

SECTION: Future Vision

DESCRIBE:

    planned feature expansions
    scalability plans
    ecosystem integrations
    long-term impact



# ============================================================
# 20. APPENDIX
# ============================================================

SECTION: Appendix

ATTACH OR SUMMARIZE SUPPORTING MATERIAL:

    diagrams
    architecture visuals
    prototype screenshots
    research summaries
    technical notes



# ============================================================
# END OF TEMPLATE
# ============================================================