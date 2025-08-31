
import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, Settings } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import SettingsPanel from './settings/SettingsPanel';
import { GeminiService, geminiApiStorage, GEMINI_MODELS } from '@/services/geminiService';
import { useCodeAnalysis } from '@/contexts/CodeAnalysisContext';
import { getContextualChatPrompt } from '@/lib/prompts';
import { toast } from 'sonner';

// Define the shape of the custom event for model changes
interface ModelChangedEvent extends CustomEvent {
  detail: {
    model: string;
  };
}

const ChatInterface: React.FC = () => {
  const {
    sourceCode,
    analysisResults,
    chatHistory,
    setChatHistory,
    isAnalysisComplete,
  } = useCodeAnalysis();

  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [selectedModel, setSelectedModel] = useState(GEMINI_MODELS[0].id);
  
  useEffect(() => {
    const apiKey = geminiApiStorage.getApiKey();
    setApiKeyMissing(!apiKey);
    
    const handleModelChange = (event: Event) => {
      const modelEvent = event as ModelChangedEvent;
      if (modelEvent.detail && modelEvent.detail.model) {
        setSelectedModel(modelEvent.detail.model);
      }
    };
    
    window.addEventListener('modelChanged', handleModelChange);
    
    return () => {
      window.removeEventListener('modelChanged', handleModelChange);
    };
  }, []);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  const handleSendMessage = async () => {
    if (inputValue.trim() === '' || !isAnalysisComplete) {
      if (!isAnalysisComplete) {
        toast.info("Please analyze some code first before starting a chat.");
      }
      return;
    }
    
    const apiKey = geminiApiStorage.getApiKey();
    if (!apiKey) {
      toast.error("Please add your Google Gemini API key in settings");
      setApiKeyMissing(true);
      return;
    }
    
    const newMessage = {
      role: 'user' as const,
      content: inputValue,
    };
    
    const updatedHistory = [...chatHistory, newMessage];
    setChatHistory(updatedHistory);
    setInputValue('');
    setIsProcessing(true);
    
    try {
      const historyString = updatedHistory.map(m => `${m.role}: ${m.content}`).join('\n');
      const contextualPrompt = getContextualChatPrompt(
        sourceCode || "No source code provided.",
        analysisResults || "No analysis provided.",
        historyString,
        inputValue
      );

      const geminiService = new GeminiService(apiKey);
      
      let response;
      try {
        response = await geminiService.generateCompletion({
          model: selectedModel,
          prompt: contextualPrompt,
          maxTokens: 1024,
          temperature: 0.7
        });
      } catch (error) {
        console.error(`Error with model ${selectedModel}, falling back to default model:`, error);
        const availableModels = await geminiService.getAvailableModels();
        if (availableModels.length > 0) {
          const fallbackModel = availableModels[0].id;
          toast.info(`Using ${fallbackModel} as fallback model`);
          
          response = await geminiService.generateCompletion({
            model: fallbackModel, 
            prompt: contextualPrompt,
            maxTokens: 1024,
            temperature: 0.7
          });
          setSelectedModel(fallbackModel);
        } else {
          throw new Error("No available models to use");
        }
      }
      
      const aiResponse = {
        role: 'assistant' as const,
        content: response,
      };
      
      setChatHistory([...updatedHistory, aiResponse]);
    } catch (error) {
      console.error('Error generating response:', error);
      toast.error('Failed to generate response. Please check your API key and try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleRecording = () => {
    toast.info("Voice recording not implemented yet");
    setIsRecording(!isRecording);
  };

  return (
    <div className="flex flex-col h-full border rounded-lg bg-background">
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-lg font-medium">Agentegrator Chat (Gemini)</h2>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Settings className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent className="overflow-y-auto sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Chat & Integration Settings</SheetTitle>
            </SheetHeader>
            <SettingsPanel />
          </SheetContent>
        </Sheet>
      </div>

      <ScrollArea className="flex-grow p-4" ref={scrollAreaRef}>
        {apiKeyMissing && (
          <Alert className="mb-4">
            <AlertDescription>
              Please configure your Google Gemini API key in settings to use the chat functionality.
            </AlertDescription>
          </Alert>
        )}
        
        <div className="space-y-4">
          {chatHistory.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground text-center">
                {isAnalysisComplete
                  ? "Analysis is complete. Ask a question about the code to start the chat."
                  : "Analyze some code to begin a conversation."}
              </p>
            </div>
          ) : (
            chatHistory.map((msg, index) => (
              <div
                key={index}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))
          )}
          
          {isProcessing && (
            <div className="flex justify-start">
              <div className="max-w-[80%] p-3 rounded-lg bg-muted text-foreground">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }}></div>
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }}></div>
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "600ms" }}></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t flex items-end gap-2">
        <Textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Type your message or instructions..."
          className="min-h-[80px] resize-none"
          disabled={isProcessing}
        />
        <div className="flex flex-col gap-2">
          <Button
            size="icon" 
            variant={isRecording ? "destructive" : "secondary"}
            onClick={toggleRecording}
            title={isRecording ? "Stop recording" : "Start voice recording"}
            disabled={isProcessing}
          >
            <Mic className="h-5 w-5" />
          </Button>
          <Button 
            size="icon" 
            onClick={handleSendMessage}
            disabled={inputValue.trim() === '' || isProcessing}
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
