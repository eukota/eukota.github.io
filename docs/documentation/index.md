# Intentional Documentation

!!! info "Comment"

    This is a documentation strategy that I have written twice now at different companies. In each instance, the underlying technology was Confluence. But the overall design could be applied to any system. Where possible, I have tried to adapt but it is a work in progress.

## What?

Intentional Documentation is the application of engineering principles to documentation. These pages present the idea along with proposed adoption strategies.

This documentation was originally written while leveraging the Confluence Wiki to generate documentation. While instructions around use of Confluence are here and work well, the overall direction of organizing documentation remains consistent.

## Why?

Speed up understanding of material, speed up onboarding, build a single source of truth, build client trust, reduce support cost, and most of all, provide repetition and consistency.

## How?

For a top-down approach, establish an audience page map and page style guide and drive adoption with support feedback loops, and curators - all covered here.

For a bottom-up approach, add Table of Contents (TOC) macros, PageTree macros, and begin to apply TOC Driven Documentation and get reviews on your docs.

Do both! :slight_smile: 

## Getting started

![Adopting Intentional Documentation](../assets/images/intentional_docs/intentional_docs_adoption.png){ style="width:70%" }


## Common Challenges

### Documentation is always out of date!

This is a symptom of poorly maintained documentation often without a Support Feedback Loop or Documentation Review practices.

### Self Documenting Code

Self documenting code is a misnomer. There are all sorts of gotchas in programming which do not self-document. Overall architecture of code does not self document. Deployment does not self-document.

## Pages in this section

### Per page

Practices that improve a single page.

- [Table of Contents](per_page/toc.md): an interactive list of local links at the top of each page, so readers can jump to what they need.
- [Page Tree](per_page/page_tree.md): a list of a page's child pages, annotated with a synopsis pulled from each one.
- [TOC Driven Documentation](per_page/toc_driven.md): write the table of contents first, the way TDD writes tests first, and let it drive the page.
- [Reviews](per_page/reviews.md): review documentation the way you review code.

### Per project

Practices that keep a whole body of documentation coherent.

- [Page Style Guide](per_project/page_style_guide.md): common standards that give every page a similar form and feel.
- [Audience Page Map](per_project/audience_page_map.md): maps first and second level pages to their audiences and content.
- [Support Feedback Loop](per_project/support_feedback_loop.md): improve support documentation over time by updating docs from the support requests they didn't answer.
- [Curators](per_project/curators.md): the people who maintain the style guide and the organization of the documents.

### Patterns and antipatterns

- [Patterns](patterns.md): reusable approaches, such as the Decisions pattern for research notes that end in a decision.
- [Antipatterns](antipatterns.md): habits to avoid, such as slide decks as documentation.
