
export type Field = {
  name: string;
  type: string;
  maxLength?: number;
  foreignKeyTo?: string;
  onDelete?: string;
  isNullable: boolean;
  isBlankable: boolean;
};

export type Schema = {
  appName: string;
  modelName: string;
  fields: Field[];
  components: {
    model: boolean;
    admin: boolean;
    serializer: boolean;
    api_views: boolean;
    urls: boolean;
    template_views: boolean;
    templates: boolean;
  };
};

export const fieldTypes = [
  'CharField',
  'TextField',
  'IntegerField',
  'FloatField',
  'DecimalField',
  'BooleanField',
  'DateField',
  'DateTimeField',
  'EmailField',
  'ForeignKey',
];

export const onDeleteOptions = [
  'models.CASCADE',
  'models.PROTECT',
  'models.SET_NULL',
  'models.SET_DEFAULT',
  'models.DO_NOTHING',
];

export const componentLabels: Record<string, string> = {
  model: 'models.py',
  admin: 'admin.py',
  serializer: 'serializers.py',
  api_views: 'api_views.py',
  urls: 'urls.py',
  template_views: 'template_views.py',
  templates: 'HTML Templates',
};

function generateModel(schema: Schema): string {
    const modelName = schema.modelName.charAt(0).toUpperCase() + schema.modelName.slice(1);
    const fieldsString = schema.fields.map(field => {
        let fieldString = `    ${field.name} = models.${field.type}(`;
        const options = [];
        if (field.type === 'CharField') options.push(`max_length=${field.maxLength || 255}`);
        if (field.type === 'DecimalField') options.push(`max_digits=10`, `decimal_places=2`);
        if (field.type === 'ForeignKey') {
            options.push(`'${schema.appName}.${field.foreignKeyTo || 'OtherModel'}'`);
            options.push(`on_delete=${field.onDelete || 'models.CASCADE'}`);
        }
        if (field.type === 'DateTimeField' && (field.name === 'created_at' || field.name === 'createdAt')) {
            options.push('auto_now_add=True');
        } else if (field.type === 'DateTimeField' && (field.name === 'updated_at' || field.name === 'updatedAt')) {
            options.push('auto_now=True');
        }

        if (field.isNullable) options.push('null=True');
        if (field.isBlankable) options.push('blank=True');
        
        fieldString += options.join(', ') + ')';
        return fieldString;
    }).join('\n');

    return `from django.db import models

class ${modelName}(models.Model):
${fieldsString}

    def __str__(self):
        return f'${modelName} object ({self.pk})' # Consider changing this to a more descriptive field
`;
}

function generateAdmin(schema: Schema): string {
    const modelName = schema.modelName.charAt(0).toUpperCase() + schema.modelName.slice(1);
    return `from django.contrib import admin
from .models import ${modelName}

@admin.register(${modelName})
class ${modelName}Admin(admin.ModelAdmin):
    list_display = ('id', ${schema.fields.slice(0, 4).map(f => `'${f.name}'`).join(', ')})
    search_fields = (${schema.fields.filter(f => f.type === 'CharField' || f.type === 'TextField').map(f => `'${f.name}'`).join(', ')},)
`;
}

function generateSerializer(schema: Schema): string {
    const modelName = schema.modelName.charAt(0).toUpperCase() + schema.modelName.slice(1);
    return `from rest_framework import serializers
from .models import ${modelName}

class ${modelName}Serializer(serializers.ModelSerializer):
    class Meta:
        model = ${modelName}
        fields = '__all__'
`;
}

function generateApiViews(schema: Schema): string {
    const modelName = schema.modelName.charAt(0).toUpperCase() + schema.modelName.slice(1);
    return `from rest_framework import viewsets
from .models import ${modelName}
from .serializers import ${modelName}Serializer

class ${modelName}ViewSet(viewsets.ModelViewSet):
    """
    API endpoint that allows users to be viewed or edited.
    """
    queryset = ${modelName}.objects.all().order_by('-created_at')
    serializer_class = ${modelName}Serializer
`;
}

function generateUrls(schema: Schema): string {
    const modelName = schema.modelName.charAt(0).toUpperCase() + schema.modelName.slice(1);
    const modelNameLower = schema.modelName.toLowerCase();
    
    const hasApi = schema.components.api_views;
    const hasTemplates = schema.components.template_views;

    if (!hasApi && !hasTemplates) {
        return `# Enable API Views or Template Views to generate URLs.\nurlpatterns = []\n`;
    }
    
    let imports = 'from django.urls import path, include\n';
    let patterns = '';
    const patternListNames = [];

    if (hasApi) {
        imports += 'from rest_framework.routers import DefaultRouter\n';
        imports += `from .api_views import ${modelName}ViewSet\n\n`;
        patterns += `router = DefaultRouter()\n`;
        patterns += `router.register(r'${modelNameLower}s', ${modelName}ViewSet)\n\n`;
        patterns += `api_urlpatterns = [\n    path('api/', include(router.urls)),\n]\n\n`;
        patternListNames.push('api_urlpatterns');
    }

    if (hasTemplates) {
        imports += `from .template_views import (\n    ${modelName}ListView,\n    ${modelName}DetailView,\n    ${modelName}CreateView,\n    ${modelName}UpdateView,\n    ${modelName}DeleteView,\n)\n\n`;
        patterns += `template_urlpatterns = [
    path('${modelNameLower}s/', ${modelName}ListView.as_view(), name='${modelNameLower}-list'),
    path('${modelNameLower}/<int:pk>/', ${modelName}DetailView.as_view(), name='${modelNameLower}-detail'),
    path('${modelNameLower}/new/', ${modelName}CreateView.as_view(), name='${modelNameLower}-create'),
    path('${modelNameLower}/<int:pk>/edit/', ${modelName}UpdateView.as_view(), name='${modelNameLower}-update'),
    path('${modelNameLower}/<int:pk>/delete/', ${modelName}DeleteView.as_view(), name='${modelNameLower}-delete'),
]\n\n`;
        patternListNames.push('template_urlpatterns');
    }

    const finalUrlpatterns = `urlpatterns = ${patternListNames.join(' + ')}\n`;
    
    return `${imports}${patterns}${finalUrlpatterns}`;
}

function generateTemplateViews(schema: Schema): string {
    const modelName = schema.modelName.charAt(0).toUpperCase() + schema.modelName.slice(1);
    const modelNameLower = schema.modelName.toLowerCase();
    const appName = schema.appName;
    
    return `from django.views.generic import ListView, DetailView, CreateView, UpdateView, DeleteView
from django.urls import reverse_lazy
from .models import ${modelName}

class ${modelName}ListView(ListView):
    model = ${modelName}
    template_name = '${appName}/${modelNameLower}_list.html'

class ${modelName}DetailView(DetailView):
    model = ${modelName}
    template_name = '${appName}/${modelNameLower}_detail.html'

class ${modelName}CreateView(CreateView):
    model = ${modelName}
    fields = '__all__'
    template_name = '${appName}/${modelNameLower}_form.html'
    success_url = reverse_lazy('${appName}:${modelNameLower}-list')

class ${modelName}UpdateView(UpdateView):
    model = ${modelName}
    fields = '__all__'
    template_name = '${appName}/${modelNameLower}_form.html'
    success_url = reverse_lazy('${appName}:${modelNameLower}-list')

class ${modelName}DeleteView(DeleteView):
    model = ${modelName}
    template_name = '${appName}/${modelNameLower}_confirm_delete.html'
    success_url = reverse_lazy('${appName}:${modelNameLower}-list')
`;
}

function generateTemplates(schema: Schema): Record<string, string> {
    const modelName = schema.modelName.charAt(0).toUpperCase() + schema.modelName.slice(1);
    const modelNameLower = schema.modelName.toLowerCase();
    const appName = schema.appName;
    
    const fields = schema.fields.map(f => f.name);

    const base_html = `<!DOCTYPE html>
<html>
<head>
    <title>${schema.modelName} CRUD</title>
    <style>
        body { font-family: sans-serif; margin: 2em; }
    </style>
</head>
<body>
    <main>
        {% block content %}
        {% endblock %}
    </main>
</body>
</html>`;

    const list_html = `{% extends "${appName}/base.html" %}

{% block content %}
    <h1>${modelName} List</h1>
    <a href="{% url '${appName}:${modelNameLower}-create' %}">Add New</a>
    <ul>
        {% for object in object_list %}
            <li>
                <a href="{% url '${appName}:${modelNameLower}-detail' object.pk %}">{{ object }}</a>
            </li>
        {% endfor %}
    </ul>
{% endblock %}`;

    const detail_html = `{% extends "${appName}/base.html" %}

{% block content %}
    <h1>${modelName} Detail</h1>
    <ul>
        ${fields.map(f => `<li><strong>${f.charAt(0).toUpperCase() + f.slice(1)}:</strong> {{ object.${f} }}</li>`).join('\n        ')}
    </ul>
    <a href="{% url '${appName}:${modelNameLower}-update' object.pk %}">Edit</a> | 
    <a href="{% url '${appName}:${modelNameLower}-delete' object.pk %}">Delete</a> | 
    <a href="{% url '${appName}:${modelNameLower}-list' %}">Back to list</a>
{% endblock %}`;

    const form_html = `{% extends "${appName}/base.html" %}

{% block content %}
    <h1>{% if object %}Edit{% else %}Create{% endif %} ${modelName}</h1>
    <form method="post">
        {% csrf_token %}
        {{ form.as_p }}
        <button type="submit">Save</button>
    </form>
    <a href="{% url '${appName}:${modelNameLower}-list' %}">Back to list</a>
{% endblock %}`;
    
    const confirm_delete_html = `{% extends "${appName}/base.html" %}

{% block content %}
    <h1>Delete ${modelName}</h1>
    <p>Are you sure you want to delete "{{ object }}"?</p>
    <form method="post">
        {% csrf_token %}
        <button type="submit">Confirm Delete</button>
    </form>
    <a href="{% url '${appName}:${modelNameLower}-list' %}">Cancel</a>
{% endblock %}`;

    const templateDir = `${schema.appName}/templates/${schema.appName}`;

    return {
        [`${templateDir}/base.html`]: base_html,
        [`${templateDir}/${modelNameLower}_list.html`]: list_html,
        [`${templateDir}/${modelNameLower}_detail.html`]: detail_html,
        [`${templateDir}/${modelNameLower}_form.html`]: form_html,
        [`${templateDir}/${modelNameLower}_confirm_delete.html`]: confirm_delete_html,
    };
}


export function generateAll(schema: Schema): Record<string, string> {
  const code: Record<string, string> = {};

  if (!schema.appName || !schema.modelName || schema.fields.length === 0) {
    return {};
  }

  if (schema.components.model) {
    code['models.py'] = generateModel(schema);
  }
  if (schema.components.admin) {
    code['admin.py'] = generateAdmin(schema);
  }
  if (schema.components.serializer) {
    code['serializers.py'] = generateSerializer(schema);
  }
  if (schema.components.api_views) {
    code['api_views.py'] = generateApiViews(schema);
  }
  if (schema.components.template_views) {
    code['template_views.py'] = generateTemplateViews(schema);
  }
  if (schema.components.urls) {
    code['urls.py'] = generateUrls(schema);
  }
  if(schema.components.templates) {
    const templates = generateTemplates(schema);
    for(const [fileName, content] of Object.entries(templates)) {
        code[fileName] = content;
    }
  }

  return code;
}

    