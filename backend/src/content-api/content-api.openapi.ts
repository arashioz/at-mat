import type {
  OpenAPIObject, OperationObject, ParameterObject, ReferenceObject, SchemaObject,
} from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';
import { ARTICLE_CATEGORIES } from '../articles/schemas/article.schema';
import { ARTICLE_INSERT_LIMIT, ARTICLE_TABLE_COLUMN_LIMIT, ARTICLE_TABLE_ROW_LIMIT } from '../common/article-format';
import { articleCopy, PAGE_TEXT_MAX_LENGTH, recipeCopy } from '../common/content-copy';
import { ContentScope } from '../content-keys/content-scopes';
import { RECIPE_FLAVORS, RECIPE_PHOTO_SLOTS } from '../recipes/recipe.types';

type Schema = SchemaObject | ReferenceObject;
const str: SchemaObject = { type: 'string' };
const int: SchemaObject = { type: 'integer' };
const date: SchemaObject = { type: 'string', format: 'date-time' };
const slug: SchemaObject = { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', maxLength: 90 };
const array = (items: Schema, maxItems?: number): SchemaObject => ({ type: 'array', items, ...(maxItems ? { maxItems } : {}) });
const ref = (name: string): ReferenceObject => ({ $ref: `#/components/schemas/${name}` });
const obj = (properties: Record<string, Schema>, required: string[] = []): SchemaObject =>
  ({ type: 'object', properties, ...(required.length ? { required } : {}), additionalProperties: false });
const text = (description: string): SchemaObject => ({ type: 'string', description });
const enumOf = (values: readonly string[]): SchemaObject => ({ type: 'string', enum: [...values] });
const revision = { type: 'integer', minimum: 0, description: 'Copy revision from the most recent recipe response.' };
const version = { ...date, description: 'Copy the exact updatedAt value from the most recent article response.' };
const key = text('Object storage key from an upload or an existing image on the site.');
const pageText = (copy: Record<string, string>) => obj(Object.fromEntries(Object.keys(copy)
  .map(field => [field, { ...str, maxLength: PAGE_TEXT_MAX_LENGTH }])));
const photoSlots = Object.fromEntries(RECIPE_PHOTO_SLOTS.map(slot => [slot, ref('RecipePhoto')]));
const articleInline = text('Supports **bold**, [label](/articles/article-slug), [label](https://example.com), and numbered citations.');
const articleInsert = obj({
  kind: enumOf(['heading', 'image', 'table']),
  afterParagraph: { ...int, minimum: 0, maximum: 20, description: 'Number of preceding paragraphs in this section. Use 0 before the first paragraph.' },
  text: { ...text('Heading text. Required for heading blocks.'), maxLength: 180 },
  photo: ref('ArticlePhoto'),
  caption: { ...text('Table caption. Required for table blocks and may be empty.'), maxLength: 240 },
  rows: {
    ...array(obj({
      cells: { ...array({ ...str, maxLength: 500 }, ARTICLE_TABLE_COLUMN_LIMIT), minItems: 1 },
    }, ['cells']), ARTICLE_TABLE_ROW_LIMIT),
    minItems: 2,
    description: 'Required for table blocks. The first row contains the column headers. Every row must have the same number of cells.',
  },
}, ['kind', 'afterParagraph']);
const articleFields = {
  slug, title: str, category: enumOf(ARTICLE_CATEGORIES), excerpt: str, intro: articleInline, author: str,
  tags: array(str, 10), seoTitle: str, metaDescription: str,
  sections: array(obj({
    id: slug, title: str, paragraphs: array(articleInline, 20), image: ref('ArticlePhoto'),
    inserts: array(articleInsert, ARTICLE_INSERT_LIMIT),
  }, ['id', 'title', 'paragraphs']), 20),
  cover: ref('ArticlePhoto'), bodyImage: ref('ArticlePhoto'), bodyImageAfter: text('Section ID after which to show bodyImage.'),
  pageText: pageText(articleCopy), takeaways: array(str, 5), faq: array(obj({ question: str, answer: articleInline }, ['question', 'answer']), 10),
  sources: array(obj({ title: str, url: str }, ['title', 'url']), 15),
  relatedArticleSlugs: array(slug, 6), relatedRecipeSlugs: array(slug, 6), productSlugs: array(enumOf(RECIPE_FLAVORS), 6),
};

const listParams: ParameterObject[] = [
  { name: 'offset', in: 'query', required: false, schema: { ...int, default: 0, minimum: 0, maximum: 100_000 } },
  { name: 'limit', in: 'query', required: false, schema: { ...int, default: 25, minimum: 1, maximum: 50 } },
];
const articleId: ParameterObject[] = [
  { name: 'id', in: 'path', required: true, schema: { ...str, pattern: '^[a-f0-9]{24}$' }, description: 'The article _id from a list or create response.' },
];
const recipeSlug: ParameterObject[] = [{ name: 'slug', in: 'path', required: true, schema: slug }];
const paginated = (items: Schema) => obj({ items: array(items), nextOffset: { ...int, nullable: true } }, ['items', 'nextOffset']);

function operation(
  operationId: string, description: string, scope: ContentScope, result: Schema,
  options: { parameters?: ParameterObject[]; body?: string; created?: boolean } = {},
): OperationObject {
  return {
    operationId, summary: operationId, description: `${description} Requires ${scope}.`,
    security: [{ contentKey: [] }],
    ...(options.parameters ? { parameters: options.parameters } : {}),
    ...(options.body ? {
      'x-openai-isConsequential': true,
      requestBody: { required: true, content: { 'application/json': { schema: ref(options.body) } } },
    } : { 'x-openai-isConsequential': false }),
    responses: {
      [options.created ? '201' : '200']: { description: 'Success', content: { 'application/json': { schema: result } } },
      400: { description: 'Validation failed or required publication fields are missing.' },
      401: { description: 'Missing, expired, revoked or invalid API key.' },
      403: { description: 'The key lacks the scope for this action.' },
      404: { description: 'Content not found.' },
      409: { description: 'Slug is in use or the draft version changed. Read the latest draft before retrying.' },
      429: { description: 'The key reached its request limit. Retry within a minute.' },
    },
  };
}

export const actionsSchema: OpenAPIObject = {
  openapi: '3.0.3',
  info: { title: 'AT Mat Content API', version: '1.0.0', description: 'Manage AT Mat article and recipe drafts, publish them, and upload editorial images.' },
  servers: [{ url: 'https://admin.at-mat.com' }],
  paths: {
    '/api/content/v1/articles': {
      get: operation('listArticles', 'List article summaries, including drafts. Use nextOffset for more.', 'articles:read', paginated(ref('ArticleSummary')), { parameters: listParams }),
      post: operation('createArticleDraft', 'Create a new article draft with a unique slug.', 'articles:create', ref('ArticleDraft'), { body: 'NewArticle', created: true }),
    },
    '/api/content/v1/articles/{id}': {
      get: operation('getArticleDraft', 'Read the latest editable article and its updatedAt value.', 'articles:read', ref('ArticleDraft'), { parameters: articleId }),
      patch: operation('editArticleDraft', 'Patch selected article fields. Send the last updatedAt as expectedUpdatedAt. Published content stays as it was until republished.', 'articles:edit', ref('ArticleDraft'), { parameters: articleId, body: 'EditArticle' }),
    },
    '/api/content/v1/articles/{id}/status': {
      patch: operation('setArticlePublication', 'Set published to publish the latest draft on the site, or draft to take it off the site. Publication requires 700–1500 words, an excerpt, intro, cover with alt text, 3+ sections and sources.', 'articles:publish', ref('ArticleDraft'), { parameters: articleId, body: 'ArticleStatus' }),
    },
    '/api/content/v1/recipes': {
      get: operation('listRecipes', 'List recipe summaries, including drafts. Use nextOffset for more.', 'recipes:read', paginated(ref('RecipeSummary')), { parameters: listParams }),
      post: operation('createRecipeDraft', 'Create a recipe draft with a unique slug. Upload photos first and use their keys.', 'recipes:create', ref('RecipeDraft'), { body: 'NewRecipe', created: true }),
    },
    '/api/content/v1/recipes/{slug}': {
      get: operation('getRecipeDraft', 'Read the complete editable recipe and its revision.', 'recipes:read', ref('RecipeDraft'), { parameters: recipeSlug }),
      put: operation('replaceRecipeDraft', 'Send the complete draft with the requested changes and the latest revision. Fields you omit are cleared. Read the current draft first.', 'recipes:edit', ref('RecipeDraft'), { parameters: recipeSlug, body: 'EditRecipe' }),
    },
    '/api/content/v1/recipes/{slug}/publish': {
      post: operation('publishRecipe', 'Publish the current recipe draft on the site. Supply the latest revision.', 'recipes:publish', ref('RecipeDraft'), { parameters: recipeSlug, body: 'RecipeRevision' }),
    },
    '/api/content/v1/recipes/{slug}/unpublish': {
      post: operation('unpublishRecipe', 'Remove a recipe from the public site and retain its draft. Supply the latest revision.', 'recipes:publish', ref('RecipeDraft'), { parameters: recipeSlug, body: 'RecipeRevision' }),
    },
    '/api/content/v1/images': {
      post: operation('uploadEditorialImage', 'Upload one JPEG, PNG or WebP image attached to this conversation (up to 5 MiB). Use the returned key in article or recipe image fields.', 'images:upload', ref('UploadedImage'), { body: 'ChatGPTImage', created: true }),
    },
  },
  components: {
    securitySchemes: { contentKey: { type: 'http', scheme: 'bearer', description: 'The API key created in AT Mat admin settings.' } },
    schemas: {
      ArticlePhoto: { ...obj({ key, alt: str, caption: str }, ['key', 'alt']), nullable: true },
      NewArticle: obj(articleFields, ['slug', 'title', 'category']),
      EditArticle: obj({ changes: obj(articleFields), expectedUpdatedAt: version }, ['changes', 'expectedUpdatedAt']),
      ArticleStatus: obj({ status: enumOf(['draft', 'published']), expectedUpdatedAt: version }, ['status', 'expectedUpdatedAt']),
      ArticleSummary: { type: 'object', properties: { _id: str, slug, title: str, category: str, status: str, updatedAt: date, hasUnpublishedChanges: { type: 'boolean' } } },
      ArticleDraft: { type: 'object', properties: { ...articleFields, _id: str, status: str, updatedAt: date, hasUnpublishedChanges: { type: 'boolean' } } },
      RecipePhoto: obj({ key, width: int, height: int, alt: str, caption: str, generated: { type: 'boolean' } }, ['key', 'width', 'height']),
      RecipeFields: obj({
        title: str, intro: str, category: str, flavor: enumOf(['', ...RECIPE_FLAVORS]), flavorLabel: str, servings: str, timing: str,
        duration: str, difficulty: str, ingredients: array(str, 50), preparation: str, tip: str,
        steps: array(obj({ title: str, text: str }), 30), photos: obj(photoSlots),
        nutrition: obj({ serving: str, rows: array(obj({ name: str, value: str }), 30), note: str }),
        faq: array(obj({ question: str, answer: str }), 20), seoTitle: str, metaDescription: str,
        extraSections: array(obj({ title: str, text: str }, ['title', 'text']), 12),
        pageText: pageText(recipeCopy), relatedRecipeSlugs: array(slug, 6), relatedArticleSlugs: array(slug, 6),
      }),
      NewRecipe: obj({ slug, draft: ref('RecipeFields') }, ['slug', 'draft']),
      EditRecipe: obj({ draft: ref('RecipeFields'), expectedRevision: revision }, ['draft', 'expectedRevision']),
      RecipeRevision: obj({ expectedRevision: revision }, ['expectedRevision']),
      RecipeSummary: { type: 'object', properties: { slug, title: str, category: str, status: str, hasUnpublishedChanges: { type: 'boolean' } } },
      RecipeDraft: { type: 'object', properties: { slug, status: str, revision: int, hasUnpublishedChanges: { type: 'boolean' }, draft: ref('RecipeFields') } },
      ChatGPTImage: obj({
        openaiFileIdRefs: { ...array(str, 1), minItems: 1, description: 'Attach exactly one JPEG, PNG or WebP file of up to 5 MiB from the conversation.' },
        description: { ...str, maxLength: 240 },
      }, ['openaiFileIdRefs']),
      UploadedImage: obj({ key, url: { ...str, format: 'uri' }, mimeType: str, size: int, width: int, height: int }, ['key', 'url', 'mimeType', 'size', 'width', 'height']),
    },
  },
};
