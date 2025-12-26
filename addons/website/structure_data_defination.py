from dataclasses import dataclass, field
from datetime import timezone

from typing_extensions import Any

from odoo import fields
from odoo.tools.json import scriptsafe

# ----------------------------
# Schema Contract
# ----------------------------


@dataclass(frozen=True)
class SchemaDefinition:
    type: str
    required: set[str]
    optional: set[str]
    allow_multiple: frozenset[str] = frozenset()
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
        required=set(),
        optional={"name", "url", "logo", "sameAs", "address", "legalName", "taxID", "vatID", "email", "numberOfEmployees", "contactPoint"},
        nested={
            "logo": "ImageObject",
            "address": "PostalAddress",
            "numberOfEmployees": "QuantitativeValue",
            "contactPoint": "ContactPoint",
        },
    ),

    "ContactPoint": SchemaDefinition(
        type="ContactPoint",
        required={"telephone", "email"},
        optional={"areaServed", "availableLanguage", "contactOption"},
    ),

    "ImageObject": SchemaDefinition(
        type="ImageObject",
        required={"url"},
        optional={"width", "height", "caption"},
    ),

    "WebPage": SchemaDefinition(
        type="WebPage",
        required={"@id"},  # canonical URL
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

    "PropertyValue": SchemaDefinition(
        type="PropertyValue",
        required={"name", "value"},
        optional=set(),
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
        allow_multiple=frozenset({"itemListElement"}),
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
        allow_multiple=frozenset({"hasPart"}),
        nested={
            "hasPart": ["BlogPosting", "Article", "WebPage", "Product"],
            "about": "Thing",
        },
    ),
}


def register_schema(definition: "SchemaDefinition") -> None:
    """
    Register a schema definition in the global registry.
    Args:
        definition (SchemaDefinition): The schema definition to register.
    """
    SCHEMA_REGISTRY[definition.type] = definition

# ----------------------------
# JSON-LD Builder
# ----------------------------


class SchemaBuilder:
    __slots__ = ("definition", "values")

    def __init__(self, schema_type: str):
        if schema_type not in SCHEMA_REGISTRY:
            raise ValueError(f"Unknown schema type: {schema_type}")
        self.definition = SCHEMA_REGISTRY[schema_type]
        self.values: dict[str, Any] = {}

    @staticmethod
    def _normalize_key(key: str) -> str:
        """
        Normalize a property key to JSON-LD format.

        Args:
            key (str): The property key to normalize.
        Returns:
            str: The normalized key.
        """
        if key == 'id':
            return '@id'
        if "_" not in key:
            return key
        parts = key.split("_")
        return parts[0] + "".join(p.capitalize() for p in parts[1:])

    def set(self, **kwargs) -> "SchemaBuilder":
        """
        Set properties on the schema node.

        Args:
            **kwargs: Key-value pairs of properties to set.
        Returns:
            SchemaBuilder: The current builder for chaining.
        Raises:
            ValueError: If a property is not allowed or if multiple values are not allowed.
        """
        for raw_key, value in kwargs.items():
            key = self._normalize_key(raw_key)
            if key not in self.definition.required and key not in self.definition.optional:
                raise ValueError(
                    f"Property '{key}' is not allowed on schema '{self.definition.type}'",
                )
            if isinstance(value, (list, tuple)) and key not in self.definition.allow_multiple:
                raise ValueError(f"'{key}' does not allow multiple values")
            self.values[key] = value
        return self

    def add_nested(self, key: str, builder: "SchemaBuilder") -> "SchemaBuilder":
        """
        Add a nested schema node.

        Args:
            key (str): The property key for the nested schema.
            builder (SchemaBuilder): The schema builder for the nested schema.
        Returns:
            SchemaBuilder: The current builder for chaining.
        Raises:
            ValueError: If the key does not allow nested schemas or if the types do not match.
        """
        key = self._normalize_key(key)
        expected = self.definition.nested.get(key)
        if expected is None:
            raise ValueError(f"'{key}' does not allow nested schemas")
        if isinstance(expected, list):
            if builder.definition.type not in expected:
                raise ValueError(
                    f"'{key}' expects one of {expected}, got '{builder.definition.type}'",
                )
        else:
            if builder.definition.type != expected:
                raise ValueError(
                    f"'{key}' expects '{expected}', got '{builder.definition.type}'",
                )

        if key in self.definition.allow_multiple:
            self.values.setdefault(key, []).append(builder)
        else:
            self.values[key] = builder

        return self

    def validate(self):
        """Validate that all required fields are present."""
        missing = self.definition.required - self.values.keys()
        if missing:
            raise ValueError(f"Missing required fields for '{self.definition.type}': {missing}")

    @staticmethod
    def datetime(dt):
        """Return an ISO-8601 string with timezone information.

        Returns:
            str | bool: Formatted timestamp or ``False`` when ``dt`` is falsy.
        """
        if not dt:
            return False
        as_datetime = fields.Datetime.to_datetime(dt)
        if not as_datetime.tzinfo:
            as_datetime = as_datetime.replace(tzinfo=timezone.utc)
        return as_datetime.isoformat()

    def render_json(self, *, indent: int = 2) -> str:
        return scriptsafe.dumps(
            SchemaRenderer.render(self),
            indent=indent,
        )

    @staticmethod
    def render_structured_data_list(builders, *, indent=2):
        if not builders:
            return False
        return scriptsafe.dumps(
            [SchemaRenderer.render(b) for b in builders],
            indent=indent,
        )

    @staticmethod
    def _schema_id_ref(schema_type, _id):
        ref = SchemaBuilder(schema_type)
        ref.values['@id'] = _id
        return ref


# ----------------------------
# Renderer with double quotes
# ----------------------------


class SchemaRenderer:
    @staticmethod
    def render(builder: SchemaBuilder, *, include_context=True):
        """
        Render a SchemaBuilder to a JSON-LD dictionary.

        Args:
            builder (SchemaBuilder): The schema node to render.
            include_context (bool, optional): Whether to include the @context key. Defaults to True.
        Returns:
            dict: The JSON-LD representation of the schema.
        """
        builder.validate()
        data: dict[str, Any] = {
            "@type": builder.definition.type,
        }
        if include_context:
            data["@context"] = "https://schema.org"

        for key, value in builder.values.items():
            normalized = SchemaRenderer._normalize(value)
            if normalized is None or normalized == []:
                continue
            if key == "@id":
                data["@id"] = normalized
            else:
                data[key] = normalized
        return data

    @staticmethod
    def _normalize(value):
        """
        Normalize a value for JSON-LD rendering.

        Args:
            value: The value to normalize.
        Returns:
            The normalized value, or None if the value should be omitted.
        """
        if value in (None, False):
            return None
        if isinstance(value, SchemaBuilder):
            return SchemaRenderer.render(value, include_context=False)
        if isinstance(value, (list, tuple)):
            normalized = [SchemaRenderer._normalize(v) for v in value if v not in (None, False)]
            return normalized or None
        return value
