
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Code,
  ClipboardCopy,
  PlusCircle,
  Sparkles,
  Trash2,
  Loader2,
  Download,
} from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";

import { getIntelligentCodeSuggestions } from "@/ai/flows/intelligent-code-suggestions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import * as generator from "@/lib/django-generator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const fieldSchema = z.object({
  name: z.string().min(1, "Field name is required."),
  type: z.string().min(1, "Field type is required."),
  maxLength: z.coerce.number().optional(),
  foreignKeyTo: z.string().optional(),
  onDelete: z.string().optional(),
  isNullable: z.boolean().default(false),
  isBlankable: z.boolean().default(false),
});

const formSchema = z.object({
  appName: z.string().min(1, "App name is required."),
  modelName: z.string().min(1, "Model name is required."),
  fields: z.array(fieldSchema).min(1, "At least one field is required."),
  components: z.object({
    model: z.boolean().default(true),
    admin: z.boolean().default(true),
    serializer: z.boolean().default(true),
    api_views: z.boolean().default(true),
    urls: z.boolean().default(true),
    template_views: z.boolean().default(false),
    templates: z.boolean().default(false),
  }),
});

type FormValues = z.infer<typeof formSchema>;
type GeneratedCode = Record<string, string>;

const defaultValues: FormValues = {
  appName: "core",
  modelName: "Product",
  fields: [
    {
      name: "name",
      type: "CharField",
      maxLength: 255,
      isNullable: false,
      isBlankable: false,
    },
    {
      name: "description",
      type: "TextField",
      isNullable: true,
      isBlankable: true,
    },
    { name: "price", type: "DecimalField", isNullable: false, isBlankable: false },
    {
      name: "created_at",
      type: "DateTimeField",
      isNullable: false,
      isBlankable: false,
    },
  ],
  components: {
    model: true,
    admin: true,
    serializer: true,
    api_views: true,
    urls: true,
    template_views: false,
    templates: false,
  },
};

export function MainPanel() {
  const { toast } = useToast();
  const [generatedCode, setGeneratedCode] = useState<GeneratedCode>({});
  const [isAiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [currentCodeForAI, setCurrentCodeForAI] = useState({ code: "", context: "" });
  const [isAiLoading, startAiTransition] = useTransition();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "fields",
  });

  const watchedValues = form.watch();
  const watchedComponents = form.watch('components');

  const { model, serializer, api_views, template_views, templates, urls } = watchedComponents;

  useEffect(() => {
    // Enforce component dependencies
    if (api_views) {
        if (!model) {
            form.setValue('components.model', true, { shouldValidate: true });
        }
        if (!serializer) {
            form.setValue('components.serializer', true, { shouldValidate: true });
        }
    }
    if (template_views && !model) {
      form.setValue('components.model', true, { shouldValidate: true });
    }
    if (templates && !template_views) {
        form.setValue('components.template_views', true, { shouldValidate: true });
    }
    if (urls && !api_views && !template_views) {
        form.setValue('components.urls', false, { shouldValidate: true });
    }
  }, [api_views, model, serializer, template_views, templates, urls, form]);


  useEffect(() => {
    const code = generator.generateAll(watchedValues);
    setGeneratedCode(code);
  }, [JSON.stringify(watchedValues)]);

  const copyToClipboard = (text: string, fileName: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard!",
      description: `${fileName} has been copied.`,
    });
  };

  const downloadFile = (filename: string, content: string) => {
    const element = document.createElement("a");
    const file = new Blob([content], {type: 'text/plain;charset=utf-8'});
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element); // Required for this to work in FireFox
    element.click();
    document.body.removeChild(element);
    toast({
        title: "Download started!",
        description: `${filename} is being downloaded.`,
      });
  }

  const handleGetAiSuggestions = (code: string, context: string) => {
    setCurrentCodeForAI({ code, context });
    setAiDialogOpen(true);
    setAiSuggestions([]);
    startAiTransition(async () => {
      try {
        const result = await getIntelligentCodeSuggestions({ code, context });
        setAiSuggestions(result.suggestions);
      } catch (error) {
        console.error("AI Suggestion error:", error);
        toast({
          variant: "destructive",
          title: "AI Suggestion Failed",
          description: "Could not fetch suggestions. Please try again.",
        });
        setAiDialogOpen(false);
      }
    });
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <Card className="lg:sticky top-8">
          <CardHeader>
            <CardTitle>Schema & Components</CardTitle>
            <CardDescription>
              Define your model schema and select which files to generate.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form className="space-y-8">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="appName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>App Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., core" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="modelName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Model Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Product" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator />

                <div>
                  <h3 className="text-lg font-medium mb-4">Model Fields</h3>
                  <div className="space-y-6">
                    {fields.map((field, index) => (
                      <div key={field.id} className="p-4 border rounded-lg space-y-4 relative">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`fields.${index}.name`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Field Name</FormLabel>
                                <FormControl>
                                  <Input {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`fields.${index}.type`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Field Type</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select a type" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {generator.fieldTypes.map((type) => (
                                      <SelectItem key={type} value={type}>{type}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        {form.watch(`fields.${index}.type`) === "CharField" && (
                          <FormField
                            control={form.control}
                            name={`fields.${index}.maxLength`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Max Length</FormLabel>
                                <FormControl>
                                  <Input type="number" {...field} value={field.value ?? ''} />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        )}
                        {form.watch(`fields.${index}.type`) === "ForeignKey" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name={`fields.${index}.foreignKeyTo`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Foreign Key To</FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g., User" {...field} value={field.value ?? ''} />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`fields.${index}.onDelete`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>on_delete</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="e.g. models.CASCADE" /></SelectTrigger></FormControl>
                                    <SelectContent>
                                      {generator.onDeleteOptions.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                </FormItem>
                              )}
                            />
                          </div>
                        )}
                        <div className="flex items-center space-x-4">
                           <FormField
                            control={form.control}
                            name={`fields.${index}.isNullable`}
                            render={({ field }) => (
                              <FormItem className="flex items-center space-x-2">
                                <FormControl>
                                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                </FormControl>
                                <FormLabel className="!mt-0 font-normal">null=True</FormLabel>
                              </FormItem>
                            )}
                          />
                           <FormField
                            control={form.control}
                            name={`fields.${index}.isBlankable`}
                            render={({ field }) => (
                              <FormItem className="flex items-center space-x-2">
                                <FormControl>
                                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                </FormControl>
                                <FormLabel className="!mt-0 font-normal">blank=True</FormLabel>
                              </FormItem>
                            )}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => append({ name: "", type: "CharField", maxLength: 255, isNullable: false, isBlankable: false })}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Field
                  </Button>
                </div>

                <Separator />

                <div>
                  <h3 className="text-lg font-medium mb-4">Components</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.keys(form.getValues().components).map((key) => {
                      const componentKey = key as keyof FormValues['components'];
                      let disabled = false;
                      let tooltipContent = '';

                      if (componentKey === 'model' && (watchedComponents.api_views || watchedComponents.template_views)) {
                        disabled = true;
                        tooltipContent = 'Required by API or Template views.';
                      }
                      if (componentKey === 'serializer' && watchedComponents.api_views) {
                        disabled = true;
                        tooltipContent = 'Required by API views.';
                      }
                      if (componentKey === 'template_views' && watchedComponents.templates) {
                        disabled = true;
                        tooltipContent = 'Required by HTML Templates.';
                      }

                      const formField = (
                        <FormField
                          key={key}
                          control={form.control}
                          name={`components.${componentKey}`}
                          render={({ field }) => (
                            <FormItem className={`flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 ${disabled ? 'cursor-not-allowed bg-muted/50' : ''}`}>
                              <FormControl>
                                <Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={disabled} />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel className={`${disabled ? 'text-muted-foreground' : ''}`}>{generator.componentLabels[key]}</FormLabel>
                              </div>
                            </FormItem>
                          )}
                        />
                      );

                      if (disabled) {
                        return (
                          <TooltipProvider key={key} delayDuration={100}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="w-full">{formField}</div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{tooltipContent}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )
                      }
                      return formField;
                    })}
                  </div>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
        
        <div className="lg:sticky top-8">
          {Object.keys(generatedCode).length > 0 ? (
            <Tabs defaultValue={Object.keys(generatedCode)[0]} className="w-full">
               <ScrollArea className="w-full pb-2">
                 <TabsList>
                  {Object.entries(generatedCode).map(([fileName]) => (
                    <TabsTrigger key={fileName} value={fileName}>{fileName}</TabsTrigger>
                  ))}
                 </TabsList>
                 <ScrollBar orientation="horizontal" />
               </ScrollArea>
              {Object.entries(generatedCode).map(([fileName, code]) => (
                <TabsContent key={fileName} value={fileName}>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-lg"><Code className="h-5 w-5"/> {fileName}</CardTitle>
                      <div className="flex items-center gap-1">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => handleGetAiSuggestions(code, `Django ${fileName}`)}>
                                <Sparkles className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent><p>Get AI Suggestions</p></TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => copyToClipboard(code, fileName)}>
                                <ClipboardCopy className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent><p>Copy to Clipboard</p></TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => downloadFile(fileName, code)}>
                                <Download className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent><p>Download File</p></TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <pre className="p-4 bg-muted/50 rounded-lg overflow-x-auto text-sm font-code text-foreground/90">
                        <code>{code}</code>
                      </pre>
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          ) : (
            <Card className="flex items-center justify-center h-96">
                <CardContent className="pt-6">
                    <p className="text-center text-muted-foreground">Select components to generate code.</p>
                </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={isAiDialogOpen} onOpenChange={setAiDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> AI Code Suggestions</DialogTitle>
          </DialogHeader>
          {isAiLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="ml-4">Thinking...</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-4">
              <p className="text-sm text-muted-foreground">AI-powered suggestions to improve your <span className="font-code text-primary/80">{currentCodeForAI.context}</span> code.</p>
              {aiSuggestions.map((suggestion, index) => (
                <div key={index} className="p-4 border rounded-lg text-sm bg-accent/20 leading-relaxed">
                  {suggestion}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
