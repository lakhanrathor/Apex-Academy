import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { insertUserSchema } from "@shared/schema";
import { Eye, EyeOff, ArrowLeft, Shield, CheckCircle, Mail } from "lucide-react";

export default function Signup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [verificationId, setVerificationId] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const form = useForm({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      phoneNumber: "",
      cityLocation: "",
    },
  });


  const signupMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/auth/signup", data);
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Account Created!",
        description: data.message,
      });
      setLocation("/login");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
    },
  });

  const sendEmailOTP = async () => {
    const email = form.getValues('email');
    
    if (!email.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address",
        variant: "destructive",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return;
    }

    setIsSendingOtp(true);

    try {
      const response = await apiRequest("POST", "/api/auth/send-email-otp", { email });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to send verification email");
      }

      setIsOtpSent(true);
      toast({
        title: "Verification Email Sent!",
        description: `We've sent a 6-digit code to ${email}. Please check your inbox.`,
      });
    } catch (error: any) {
      console.error('Error sending email OTP:', error);
      toast({
        title: "Failed to Send Verification Email",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const verifyEmailOTP = async () => {
    if (!otp.trim()) {
      toast({
        title: "OTP Required",
        description: "Please enter the verification code",
        variant: "destructive",
      });
      return;
    }

    if (otp.length !== 6) {
      toast({
        title: "Invalid OTP",
        description: "Please enter the 6-digit verification code",
        variant: "destructive",
      });
      return;
    }

    const email = form.getValues('email');
    setIsVerifyingOtp(true);

    try {
      const response = await apiRequest("POST", "/api/auth/verify-email-otp", { email, otp });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to verify email");
      }

      setIsEmailVerified(true);
      toast({
        title: "Email Verified!",
        description: "Your email address has been successfully verified",
      });
    } catch (error: any) {
      console.error('Error verifying email OTP:', error);
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid OTP. Please try again",
        variant: "destructive",
      });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const onSubmit = (data: any) => {
    if (!isEmailVerified) {
      toast({
        title: "Email Verification Required",
        description: "Please verify your email address before creating account",
        variant: "destructive",
      });
      return;
    }
    
    signupMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4">
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setLocation("/")}
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">ACA</span>
              </div>
              <span className="font-semibold text-purple-600">Apex Career Academy</span>
            </div>
          </div>
          <div className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-900" data-testid="text-title">
              Create Your Account
            </CardTitle>
            <CardDescription className="text-gray-600" data-testid="text-subtitle">
              Join Apex Career Academy today
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700">Full Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter your full name" 
                        {...field} 
                        data-testid="input-fullname"
                        className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700">Email Address</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Input 
                            type="email" 
                            placeholder="Enter your email address" 
                            {...field} 
                            data-testid="input-email"
                            className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                            disabled={isEmailVerified}
                          />
                          {!isEmailVerified && (
                            <Button
                              type="button"
                              onClick={sendEmailOTP}
                              disabled={isSendingOtp || !field.value.trim()}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-4"
                              data-testid="button-send-email-otp"
                            >
                              {isSendingOtp ? (
                                <>Sending...</>
                              ) : (
                                <>
                                  <Mail className="w-4 h-4 mr-1" />
                                  Send OTP
                                </>
                              )}
                            </Button>
                          )}
                          {isEmailVerified && (
                            <div className="flex items-center px-3 py-2 bg-green-50 border border-green-200 rounded-md">
                              <CheckCircle className="w-4 h-4 text-green-600 mr-1" />
                              <span className="text-green-700 text-sm font-medium">Verified</span>
                            </div>
                          )}
                        </div>
                        
                        {isOtpSent && !isEmailVerified && (
                          <div className="space-y-2">
                            <div className="p-2 bg-blue-50 border border-blue-200 rounded-md">
                              <p className="text-blue-800 text-sm">
                                Verification code sent to <strong>{field.value}</strong>
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Input
                                type="text"
                                placeholder="Enter 6-digit code"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                maxLength={6}
                                className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                                data-testid="input-email-otp"
                              />
                              <Button
                                type="button"
                                onClick={verifyEmailOTP}
                                disabled={isVerifyingOtp || !otp.trim()}
                                className="bg-green-600 hover:bg-green-700 text-white px-4"
                                data-testid="button-verify-email-otp"
                              >
                                {isVerifyingOtp ? (
                                  <>Verifying...</>
                                ) : (
                                  <>
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Verify
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700">Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input 
                          type={showPassword ? "text" : "password"}
                          placeholder="Create a password" 
                          {...field} 
                          data-testid="input-password"
                          className="border-gray-300 focus:border-purple-500 focus:ring-purple-500 pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                          data-testid="button-toggle-password"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-400" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-400" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700">Phone Number</FormLabel>
                    <FormControl>
                      <Input 
                        type="tel" 
                        placeholder="+919876543210" 
                        {...field} 
                        data-testid="input-phone"
                        className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                      />
                    </FormControl>
                    <FormMessage />
                    <p className="text-xs text-gray-500 mt-1">
                      Include country code (e.g., +91 for India)
                    </p>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="cityLocation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700">
                      City/Location <span className="text-gray-400 text-sm font-normal">(Optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter your city or location (optional)" 
                        {...field} 
                        data-testid="input-location"
                        className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3"
                disabled={signupMutation.isPending}
                data-testid="button-create-account"
              >
                {signupMutation.isPending ? "Creating Account..." : "Create Account"}
              </Button>
            </form>
          </Form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <Link href="/login" data-testid="link-login">
                <span className="text-purple-600 hover:text-purple-700 font-medium cursor-pointer">
                  Sign in
                </span>
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}