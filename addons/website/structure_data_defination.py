# Part of Odoo. See LICENSE file for full copyright and licensing details.

"""
Schema.org JSON-LD Builder for Website module.

This builder aims to facilitate the creation of structured data
in compliance with Schema.org specifications.

Features:
    - Type-safe property setting with validation (in test mode)
    - Automatic snake_case to camelCase conversion
    - Nested schema support with type checking
    - Multiple value support for array properties
    - Method chaining for clean API
    - Predefined schema definitions for common types

Components:
    - SchemaDefinition: Data class defining schema types and properties
    - SchemaBuilder: Main class for building schema nodes
        - set(): Set properties on the schema
        - add_nested(): Add nested schema nodes
        - validate(): Validate required fields and types
        - render_json(): Render schema as JSON-LD string
        - render_structured_data_list(): Render multiple schemas as JSON-LD array
        - create_id_reference(): Create a schema reference by @id
    - SchemaRenderer: Renders SchemaBuilder instances to JSON-LD strings
        - render(): Render a SchemaBuilder to a JSON-LD dictionary
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import timezone

from typing_extensions import Any

from odoo import fields
from odoo.tools import config
from odoo.tools.json import scriptsafe

# Validate in test mode only
_VALIDATION_ENABLED = bool(config['test_enable']) or False


def is_validation_enabled() -> bool:
    """Check if schema validation is currently enabled."""
    return _VALIDATION_ENABLED


# ----------------------------
# Schema Contract
# ----------------------------


@dataclass(frozen=True)
class SchemaDefinition:
    """
    Defines a Schema.org type with its properties and constraints.

    Args:
        type: Schema.org type name (e.g., "Product", "Organization")
        required: Set of required property names
        optional: Set of optional property names
        allow_multiple: Properties that can have array values
        nested: Mapping of properties to their nested schema type(s)
    """
    type: str
    required: set[str]
    optional: set[str]
    allow_multiple: set[str] = field(default_factory=set)
    nested: dict[str, str | list[str]] = field(default_factory=dict)

# ----------------------------
# Schema Registry
# ----------------------------


SCHEMA_REGISTRY: dict[str, SchemaDefinition] = {
    "Person": SchemaDefinition(
        type="Person",
        required={"name"},
        optional={"url", "sameAs", "image", "jobTitle", "worksFor"},
        nested={"worksFor": "Organization"},
    ),

    "Organization": SchemaDefinition(
        type="Organization",
        # There is no required field for Organization, But add as many as
        # optional fields possible.
        required=set(),
        optional={
            "address", "alternateName", "contactPoint", "description",
            "duns", "email", "foundingDate", "globalLocationNumber",
            "hasMerchantReturnPolicy", "hasMemberProgram", "hasShippingService",
            "iso6523Code", "legalName", "leiCode", "logo", "naics", "name",
            "numberOfEmployees", "sameAs", "taxID", "telephone", "vatID", "url",
        },
        allow_multiple={"sameAs", "contactPoint"},
        nested={
            "logo": "ImageObject",
            "address": "PostalAddress",
            "numberOfEmployees": "QuantitativeValue",
            "contactPoint": "ContactPoint",
            "hasMerchantReturnPolicy": "MerchantReturnPolicy",
            "hasShippingService": "ShippingService",
            "hasMemberProgram": "MemberProgram",
        },
    ),

    "ContactPoint": SchemaDefinition(
        type="ContactPoint",
        required={"telephone", "email"},
        optional={
            "areaServed", "availableLanguage", "contactOption",
            "contactType", "faxNumber", "hoursAvailable", "productSupported",
        },
        allow_multiple={
            "areaServed", "availableLanguage", "contactOption", "productSupported",
        },
        nested={
            "hoursAvailable": "OpeningHoursSpecification",
            "productSupported": "Product",
        },
    ),

    "ImageObject": SchemaDefinition(
        type="ImageObject",
        required={"url"},
        optional={"width", "height", "caption"},
    ),

    "WebPage": SchemaDefinition(
        type="WebPage",
        required=set(),
        optional={"name", "description", "lastReviewed"},
    ),

    "PostalAddress": SchemaDefinition(
        type="PostalAddress",
        required={
            "streetAddress",
            "addressLocality",
            "addressRegion",
            "postalCode",
            "addressCountry",
        },
        optional=set(),
    ),

    "Place": SchemaDefinition(
        type="Place",
        required=set(),
        optional={"name", "address"},
        nested={"address": "PostalAddress"},
    ),

    "QuantitativeValue": SchemaDefinition(
        type="QuantitativeValue",
        required={"unitText"},
        optional={"minValue", "maxValue", "value"},
    ),

    "MonetaryAmount": SchemaDefinition(
        type="MonetaryAmount",
        required={"currency"},
        optional={"value"},
        nested={"value": "QuantitativeValue"},
    ),

    "ListItem": SchemaDefinition(
        type="ListItem",
        required={"position", "name"},
        optional={"item"},
    ),

    "BreadcrumbList": SchemaDefinition(
        type="BreadcrumbList",
        required={"itemListElement"},
        optional=set(),
        allow_multiple={"itemListElement"},
        nested={"itemListElement": "ListItem"},
    ),

    "Country": SchemaDefinition(
        type="Country",
        required={"name"},
        optional={"alternateName"},
    ),

    "CollectionPage": SchemaDefinition(
        type="CollectionPage",
        required=set(),
        optional={"name", "description", "hasPart", "about", "url"},
        allow_multiple={"hasPart"},
        nested={
            "hasPart": ["BlogPosting", "Article", "WebPage", "Product"],
            "about": "Thing",
        },
    ),

    "Thing": SchemaDefinition(
        type="Thing",
        required=set(),
        optional={"name", "description", "url"},
    ),

    "Product": SchemaDefinition(
        type="Product",
        required={"name"},
        optional={
            "description", "image", "sku", "gtin", "gtin13", "brand",
            "offers", "category", "mpn", "review", "aggregateRating", "url",
        },
        allow_multiple={"offers", "review"},
        nested={
            "brand": "Organization",
            "offers": "Offer",
            "review": "Review",
            "aggregateRating": "AggregateRating",
        },
    ),

    "Offer": SchemaDefinition(
        type="Offer",
        required={"price", "priceCurrency"},
        optional={
            "url", "itemCondition", "priceValidUntil", "seller",
            "eligibleRegion", "validFrom", "sku", "availability",
        },
        nested={
            "seller": "Organization",
            "eligibleRegion": "Country",
        },
    ),

    "Review": SchemaDefinition(
        type="Review",
        required={"author", "reviewBody", "reviewRating"},
        optional={"datePublished", "publisher", "itemReviewed", "name"},
        nested={
            "author": "Person",
            "publisher": "Organization",
            "itemReviewed": "Product",
            "reviewRating": "Rating",
        },
    ),

    "Rating": SchemaDefinition(
        type="Rating",
        required={"ratingValue"},
        optional={"bestRating", "worstRating"},
    ),

    "AggregateRating": SchemaDefinition(
        type="AggregateRating",
        required={"ratingValue", "reviewCount"},
        optional={"bestRating", "worstRating", "ratingCount"},
    ),

    "ProductGroup": SchemaDefinition(
        type="ProductGroup",
        required={"name"},
        optional={
            "description", "image", "brand", "hasVariant",
            "url", "sku", "productGroupID", "variesBy",
        },
        allow_multiple={"hasVariant", "variesBy"},
        nested={
            "brand": "Organization",
            "hasVariant": "Product",
        },
    ),

    "Blog": SchemaDefinition(
        type="Blog",
        required={"name", "url"},
        optional={"description", "image", "publisher", "blogPost", "hasPart"},
        allow_multiple={"blogPost", "hasPart"},
        nested={
            "publisher": "Organization",
            "image": "ImageObject",
            "blogPost": "BlogPosting",
            "hasPart": "BlogPosting",
        },
    ),

    "BlogPosting": SchemaDefinition(
        type="BlogPosting",
        required={"headline", "url", "datePublished"},
        optional={
            "description",
            "image",
            "articleBody",
            "author",
            "publisher",
            "keywords",
            "articleSection",
            "inLanguage",
            "wordCount",
            "isPartOf",
            "dateModified",
        },
        nested={
            "author": "Person",
            "image": "ImageObject",
            "publisher": "Organization",
            "isPartOf": "Blog",
        },
    ),

    "PropertyValue": SchemaDefinition(
        type="PropertyValue",
        required={"name", "value"},
        optional=set(),
    ),

    "JobPosting": SchemaDefinition(
        type="JobPosting",
        required={
            "title", "datePosted", "description",
            "hiringOrganization", "jobLocation",
        },
        optional={
            "employmentType", "validThrough", "baseSalary",
            "jobLocationType", "applicantLocationRequirements",
            "incentiveCompensation", "industry", "workHours",
            "educationRequirements", "experienceRequirements",
            "skills", "responsibilities", "jobBenefits",
            "url", "identifier", "directApply",
        },
        allow_multiple={"employmentType"},
        nested={
            "hiringOrganization": "Organization",
            "jobLocation": "Place",
            "baseSalary": "MonetaryAmount",
            "identifier": "PropertyValue",
            "applicantLocationRequirements": "Country",
        },
    ),

    "QAPage": SchemaDefinition(
        type="QAPage",
        required={"mainEntity"},
        optional={"name", "description", "url"},
        nested={"mainEntity": "Question"},
    ),

    "Question": SchemaDefinition(
        type="Question",
        required={"name", "text", "answerCount", "author"},
        optional={
            "upvoteCount", "datePublished", "url", "acceptedAnswer",
            "suggestedAnswer", "dateModified", "image", "video",
        },
        allow_multiple={"suggestedAnswer"},
        nested={
            "image": "ImageObject",
            "video": "VideoObject",
            "author": "Person",
            "acceptedAnswer": "Answer",
            "suggestedAnswer": "Answer",
        },
    ),

    "VideoObject": SchemaDefinition(
        type="VideoObject",
        required={"name", "thumbnailUrl", "uploadDate"},
        optional={
            "contentUrl", "duration", "embedUrl", "expires", "hasPart",
            "ineligibleRegion", "interactionStatistic", "publication",
            "regionsAllowed",
        },
    ),

    "Answer": SchemaDefinition(
        type="Answer",
        required={"text", "datePublished", "author", "url"},
        optional={"upvoteCount"},
        nested={"author": "Person"},
    ),

    "WebSite": SchemaDefinition(
        type="WebSite",
        required={"url", "potentialAction"},
        optional={"name", "description", "publisher", "inLanguage", "issn"},
        nested={
            "potentialAction": "SearchAction",
            "publisher": "Organization",
        },
    ),

    "SearchAction": SchemaDefinition(
        type="SearchAction",
        required={"target", "query-input"},
        optional=set(),
    ),

    "ItemList": SchemaDefinition(
        type="ItemList",
        required={"itemListElement"},
        optional={"numberOfItems", "name", "description"},
        allow_multiple={"itemListElement"},
        nested={
            "itemListElement": "ListItem",
        },
    ),
}


def register_schema(definition: SchemaDefinition) -> None:
    """
    Register a custom schema definition in the global registry.

    Args:
        definition: The schema definition to register

    Example:
        >>> custom = SchemaDefinition(
        ...     type="CustomProduct",
        ...     required={"name", "customField"},
        ...     optional={"description"}
        ... )
        >>> register_schema(custom)
    """
    SCHEMA_REGISTRY[definition.type] = definition


def extend_schema(schema_type: str, *,
                  add_required: set[str] | None = None,
                  add_optional: set[str] | None = None,
                  remove_optional: set[str] | None = None,
                  add_nested: dict[str, str | list[str]] | None = None,
                  add_allow_multiple: set[str] | None = None) -> None:
    """
    Extend an existing schema definition with additional properties.

    Args:
        schema_type: The schema type to extend
        add_required: Additional required properties to add
        add_optional: Additional optional properties to add
        remove_optional: Optional properties to remove
        add_nested: Additional nested properties to add
        add_allow_multiple: Additional properties that allow multiple values

    Example:
        >>> extend_schema(
        ...     "Product",
        ...     add_required={"customField"},
        ...     add_optional={"additionalInfo"},
        ...     add_nested={"additionalInfo": "PropertyValue"},
        ...     add_allow_multiple={"additionalInfo"}
        ... )
    """
    if schema_type not in SCHEMA_REGISTRY:
        raise ValueError(f"Unknown schema: {schema_type}")

    current = SCHEMA_REGISTRY[schema_type]
    new_required = set(current.required)
    new_optional = set(current.optional)
    new_nested = dict(current.nested)
    new_allow_multiple = set(current.allow_multiple)

    if add_required:
        new_required.update(add_required)
        new_optional -= add_required
    if add_optional:
        new_optional.update(add_optional)
    if remove_optional:
        new_optional -= remove_optional
    if add_nested:
        new_nested.update(add_nested)
    if add_allow_multiple:
        new_allow_multiple.update(add_allow_multiple)

    SCHEMA_REGISTRY[schema_type] = SchemaDefinition(
        type=current.type,
        required=new_required,
        optional=new_optional,
        allow_multiple=new_allow_multiple,
        nested=new_nested,
    )

# ----------------------------
# JSON-LD Builder
# ----------------------------


class SchemaBuilder:
    """
    Fluent builder for creating Schema.org JSON-LD structures.

    Features:
        - Type-safe property setting with validation (in test mode)
        - Automatic snake_case to camelCase conversion
        - Nested schema support with type checking
        - Multiple value support for array properties
        - Method chaining for clean API

    Validation is only performed when:
        - Odoo is running in test mode

    Example:
        >>> product = SchemaBuilder("Product")
        >>> product.set(name="Laptop", brand="TechCorp", sku="LAP-001")
        >>>
        >>> offer = SchemaBuilder("Offer")
        >>> offer.set(price=999.99, price_currency="USD", availability="InStock")
        >>> product.add_nested(offers=offer)
        >>>
        >>> json_ld = product.render_json()
    """
    __slots__ = ("_is_reference", "definition", "values")

    def __init__(self, schema_type: str, *, is_reference: bool = False):
        if schema_type not in SCHEMA_REGISTRY:
            raise ValueError(f"Unknown schema type: {schema_type}")
        self.definition = SCHEMA_REGISTRY[schema_type]
        self._is_reference = is_reference
        self.values: dict[str, Any] = {}

    @staticmethod
    def _normalize_key(key: str) -> str:
        """
        Normalize a property key to JSON-LD format.
        Converts snake_case to camelCase and handles special cases.
        """
        if key == 'id':
            return '@id'
        if "_" not in key:
            return key
        parts = key.split("_")
        if parts[-1] == "id":
            return (
                parts[0]
                + "".join(p.capitalize() for p in parts[1:-1])
                + "ID"
            )
        return parts[0] + "".join(p.capitalize() for p in parts[1:])

    @staticmethod
    def _contains_schema_builder(value):
        if isinstance(value, SchemaBuilder):
            return True
        if isinstance(value, (list, tuple)):
            return any(isinstance(item, SchemaBuilder) for item in value)
        return False

    def set(self, **kwargs) -> SchemaBuilder:
        """
        Set properties on the schema.
        Properties are automatically converted from snake_case to camelCase.

        Args:
            **kwargs: Property name-value pairs

        Returns:
            Self for method chaining

        Example:
            >>> product = SchemaBuilder("Product")
            >>> product.set(name="Widget", price=29.99, brand="BrandName")
        """
        # Always store values (with key normalization)
        for raw_key, value in kwargs.items():
            key = self._normalize_key(raw_key)
            self.values[key] = value
        return self

    def add_nested(self, **kwargs) -> SchemaBuilder:
        """
        Add nested schema node(s).

        Args:
            **kwargs: Property name to SchemaBuilder mapping

        Returns:
            Self for method chaining

        Example:
            >>> product = SchemaBuilder("Product")
            >>> product.add_nested(
            ...     offers=offer,
            ...     brand=brand,
            ...     aggregateRating=rating
            ... )
        """
        for raw_key, builder in kwargs.items():
            if not builder:
                continue

            key = self._normalize_key(raw_key)
            if isinstance(builder, (list, tuple)):
                self.values.setdefault(key, []).extend(builder)
            else:
                if key in self.definition.allow_multiple:
                    self.values.setdefault(key, []).append(builder)
                else:
                    self.values[key] = builder
        return self

    def validate(self):
        """
        Validate that all required fields are present.

        This method is always available but only performs validation
        when explicitly called (typically in tests).

        Recursively validates nested schemas as well.

        Raises:
            ValueError: If required fields are missing or nested schemas are invalid
        """
        if self._is_reference:
            return

        missing = self.definition.required - self.values.keys()
        if missing:
            raise ValueError(
                f"Missing required fields for '{self.definition.type}': "
                f"{', '.join(sorted(missing))}",
            )

        allowed = self.definition.required | self.definition.optional | {"@id"}
        invalid = self.values.keys() - allowed
        if invalid:
            raise ValueError(
                f"Invalid properties on '{self.definition.type}': "
                f"{', '.join(sorted(invalid))}",
            )

        for key, value in self.values.items():
            if key in self.definition.nested:
                expected = self.definition.nested[key]
                builders = value if isinstance(value, (list, tuple)) else [value]

                for b in builders:
                    if not isinstance(b, SchemaBuilder):
                        raise TypeError(f"Property '{key}' on '{self.definition.type}' expects a SchemaBuilder")

                    if isinstance(expected, list):
                        if b.definition.type not in expected:
                            raise ValueError(
                                f"Property '{key}' on '{self.definition.type}' expects one of {expected}, "
                                f"got '{b.definition.type}'",
                            )
                    else:
                        if b.definition.type != expected:
                            raise ValueError(
                                f"Property '{key}' on '{self.definition.type}' expects '{expected}', "
                                f"got '{b.definition.type}'",
                            )
            elif self._contains_schema_builder(self.values[key]):
                # Someone used set() with a SchemaBuilder - should use add_nested()
                raise ValueError(
                    f"Property '{key}' contains a SchemaBuilder. Use add_nested() instead of set().",
                )

        for value in self.values.values():
            if isinstance(value, SchemaBuilder):
                value.validate()
            elif isinstance(value, (list, tuple)):
                for item in value:
                    if isinstance(item, SchemaBuilder):
                        item.validate()

    @staticmethod
    def datetime(dt):
        """
        Convert datetime to ISO-8601 string with timezone information.

        Args:
            dt: Datetime object or compatible value

        Returns:
            ISO-8601 formatted string with timezone, or False if dt is falsy

        Example:
            >>> from datetime import datetime
            >>> dt = datetime(2025, 1, 15, 10, 30)
            >>> SchemaBuilder.datetime(dt)
            '2025-01-15T10:30:00+00:00'
        """
        if not dt:
            return False
        as_datetime = fields.Datetime.to_datetime(dt)
        if as_datetime and not as_datetime.tzinfo:
            as_datetime = as_datetime.replace(tzinfo=timezone.utc)
        return as_datetime.isoformat() if as_datetime else None

    def render_json(self, *, indent: int = 2) -> str:
        """
        Render the schema as JSON-LD string.

        In test mode: Validates schema before rendering.

        Args:
            indent: JSON indentation level (default: 2)

        Returns:
            JSON-LD string ready for use in HTML

        Raises:
            ValueError: (Only in test mode) If schema validation fails

        Example:
            >>> product = SchemaBuilder("Product")
            >>> product.set(name="Widget")
            >>> json_ld = product.render_json()
        """
        return scriptsafe.dumps(
            SchemaRenderer.render(self, validate=is_validation_enabled()),
            indent=indent,
        )

    @staticmethod
    def render_structured_data_list(builders, *, indent=2):
        """
        Render multiple schemas as a JSON-LD array.

        In test mode: Validates all schemas before rendering.

        Args:
            builders: List of SchemaBuilder instances
            indent: JSON indentation level (default: 2)

        Returns:
            JSON-LD array string, or False if builders is empty

        Raises:
            ValueError: (Only in test mode) If any schema validation fails

        Example:
            >>> org = SchemaBuilder("Organization")
            >>> org.set(name="Example Corp")
            >>> website = SchemaBuilder("WebSite")
            >>> website.set(name="Example Site", url="https://example.com")
            >>> json_ld = SchemaBuilder.render_structured_data_list([org, website])
        """
        if not builders:
            return False
        return scriptsafe.dumps(
            [SchemaRenderer.render(b, validate=is_validation_enabled()) for b in builders],
            indent=indent,
        )

    @staticmethod
    def create_id_reference(schema_type, _id):
        """
        Create a schema reference by @id (for avoiding duplication).

        Useful when you want to reference an entity defined elsewhere on the page.

        Args:
            schema_type: The schema type
            _id: The @id value (URL)

        Returns:
            SchemaBuilder with only @id set

        Example:
            >>> # Define organization once
            >>> org = SchemaBuilder("Organization")
            >>> org.set(id="https://example.com/#organization", name="Example Corp")
            >>>
            >>> # Reference it elsewhere
            >>> person = SchemaBuilder("Person")
            >>> org_ref = SchemaBuilder.create_id_reference(
            ...     "Organization",
            ...     "https://example.com/#organization"
            ... )
            >>> person.add_nested(works_for=org_ref)
        """
        ref = SchemaBuilder(schema_type, is_reference=True)
        ref.values['@id'] = _id
        return ref


# ----------------------------
# Schema Renderer
# ----------------------------


class SchemaRenderer:
    @staticmethod
    def render(builder: SchemaBuilder, *, include_context=True, validate=True):
        """
        Render a SchemaBuilder to a JSON-LD dictionary.

        Args:
            builder: The schema node to render
            include_context: Whether to include the @context key (default: True)
            validate: Whether to validate before rendering (default: True)

        Returns:
            JSON-LD dictionary

        Raises:
            ValueError: If validation is enabled and fails
        """
        if validate:
            builder.validate()

        data: dict[str, Any] = {
            "@type": builder.definition.type,
        }
        if include_context:
            data["@context"] = "https://schema.org"

        for key, value in builder.values.items():
            normalized = SchemaRenderer._normalize(value, validate=validate)
            if normalized is None or normalized == []:
                continue
            if key == "@id":
                data["@id"] = normalized
            else:
                data[key] = normalized
        return data

    @staticmethod
    def _normalize(value, validate=True):
        """
        Normalize a value for JSON-LD rendering.

        Args:
            value: The value to normalize.
            validate: Whether to validate nested schemas

        Returns:
            The normalized value, or None if the value should be omitted.
        """
        if value is None or value is False:
            return None
        if isinstance(value, SchemaBuilder):
            return SchemaRenderer.render(value, include_context=False, validate=validate)
        if isinstance(value, (list, tuple)):
            normalized = [
                SchemaRenderer._normalize(v, validate=validate)
                for v in value
                if v not in (None, False)
            ]
            if not normalized:
                return None
            # If array contains single value then it is okay to not be an array
            return normalized if len(normalized) > 1 else normalized[0]
        return value


def create_breadcrumbs(items: list[tuple[str, str] | None]) -> SchemaBuilder:
    """
    Quick helper to create a BreadcrumbList.

    Args:
        items: List of (name, url) tuples (None items are automatically filtered)

    Returns:
        SchemaBuilder for BreadcrumbList

    Example:
        >>> breadcrumbs = create_breadcrumbs([
        ...     ("Home", "https://example.com/"),
        ...     ("Products", "https://example.com/products") if show_products else None,
        ...     ("Widget", "https://example.com/products/widget")
        ... ])
    """
    breadcrumbs = SchemaBuilder("BreadcrumbList")

    # Filter out None items
    valid_items = [item for item in items if item is not None]

    for position, (name, url) in enumerate(valid_items, start=1):
        item = SchemaBuilder("ListItem")
        item.set(position=position, name=name, item=url)
        breadcrumbs.add_nested(item_list_element=item)

    return breadcrumbs
