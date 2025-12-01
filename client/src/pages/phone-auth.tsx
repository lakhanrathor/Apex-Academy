import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Phone, Shield, CheckCircle } from 'lucide-react';
import { auth, PhoneAuthProvider, RecaptchaVerifier, signInWithCredential } from '@/lib/firebase';
import { ConfirmationResult } from 'firebase/auth';

export default function PhoneAuth() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [verificationId, setVerificationId] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userUID, setUserUID] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    // Initialize RecaptchaVerifier when component mounts
    const initializeRecaptcha = () => {
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'normal',
          callback: () => {
            // reCAPTCHA solved, allow signInWithPhoneNumber
          },
          'expired-callback': () => {
            toast({
              title: "reCAPTCHA Expired",
              description: "Please solve the reCAPTCHA again",
              variant: "destructive",
            });
          }
        });
      }
    };

    initializeRecaptcha();

    // Cleanup on unmount
    return () => {
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    };
  }, [toast]);

  const sendOTP = async () => {
    if (!phoneNumber.trim()) {
      toast({
        title: "Phone Number Required",
        description: "Please enter your phone number",
        variant: "destructive",
      });
      return;
    }

    // Validate phone number format (basic validation)
    if (!phoneNumber.startsWith('+')) {
      toast({
        title: "Invalid Format",
        description: "Phone number must include country code (e.g., +919876543210)",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const phoneProvider = new PhoneAuthProvider(auth);
      const verificationId = await phoneProvider.verifyPhoneNumber(
        phoneNumber,
        window.recaptchaVerifier
      );
      
      setVerificationId(verificationId);
      setIsOtpSent(true);
      toast({
        title: "OTP Sent!",
        description: `Verification code sent to ${phoneNumber}`,
      });
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      toast({
        title: "Failed to Send OTP",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!otp.trim()) {
      toast({
        title: "OTP Required",
        description: "Please enter the verification code",
        variant: "destructive",
      });
      return;
    }

    if (!verificationId) {
      toast({
        title: "Error",
        description: "No verification ID found. Please request OTP again",
        variant: "destructive",
      });
      return;
    }

    setIsVerifying(true);

    try {
      const credential = PhoneAuthProvider.credential(verificationId, otp);
      const userCredential = await signInWithCredential(auth, credential);
      
      setUserUID(userCredential.user.uid);
      setIsLoggedIn(true);
      toast({
        title: "Login Successful!",
        description: `Welcome! Your UID: ${userCredential.user.uid}`,
      });
    } catch (error: any) {
      console.error('Error verifying OTP:', error);
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid OTP. Please try again",
        variant: "destructive",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const resetAuth = () => {
    setPhoneNumber('');
    setOtp('');
    setVerificationId('');
    setConfirmationResult(null);
    setIsOtpSent(false);
    setIsLoggedIn(false);
    setUserUID('');
    
    // Clear and reinitialize reCAPTCHA
    if (window.recaptchaVerifier) {
      window.recaptchaVerifier.clear();
      window.recaptchaVerifier = null;
    }
    
    // Reinitialize after clearing
    setTimeout(() => {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'normal',
        callback: () => {
          // reCAPTCHA solved
        }
      });
    }, 100);
  };

  // Success screen
  if (isLoggedIn) {
    return (
      <div className="min-h-screen py-16 bg-muted/30">
        <div className="max-w-md mx-auto px-4">
          <Card className="border-green-200 bg-green-50 dark:bg-green-900/20">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-800 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <CardTitle className="text-green-800 dark:text-green-200">Login Successful!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border">
                <p className="text-sm text-muted-foreground mb-2">Your User ID:</p>
                <p className="font-mono text-sm bg-gray-100 dark:bg-gray-700 p-2 rounded break-all">
                  {userUID}
                </p>
              </div>
              
              <p className="text-green-700 dark:text-green-300">
                Welcome to Apex Career Academy Sohaya!
              </p>
              
              <Button 
                onClick={resetAuth}
                variant="outline"
                className="w-full"
                data-testid="button-try-again"
              >
                Try Another Number
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-16 bg-muted/30">
      <div className="max-w-md mx-auto px-4">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-800 rounded-full flex items-center justify-center mb-4">
              <Phone className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <CardTitle>Phone Verification</CardTitle>
            <p className="text-muted-foreground">
              Enter your phone number to receive a verification code
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {!isOtpSent ? (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="phone-number">Phone Number</Label>
                  <Input
                    id="phone-number"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+919876543210"
                    className="mt-2"
                    data-testid="input-phone-number"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Include country code (e.g., +91 for India)
                  </p>
                </div>

                {/* reCAPTCHA Container */}
                <div id="recaptcha-container" className="flex justify-center"></div>

                <Button
                  onClick={sendOTP}
                  disabled={isLoading}
                  className="w-full"
                  data-testid="button-send-otp"
                >
                  {isLoading ? 'Sending OTP...' : 'Send OTP'}
                  <Shield className="w-4 h-4 ml-2" />
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-blue-800 dark:text-blue-200 text-sm">
                    OTP sent to <strong>{phoneNumber}</strong>
                  </p>
                </div>

                <div>
                  <Label htmlFor="otp">Verification Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    className="mt-2 text-center text-lg font-mono"
                    data-testid="input-otp"
                  />
                </div>

                <Button
                  onClick={verifyOTP}
                  disabled={isVerifying}
                  className="w-full"
                  data-testid="button-verify-otp"
                >
                  {isVerifying ? 'Verifying...' : 'Verify OTP'}
                  <CheckCircle className="w-4 h-4 ml-2" />
                </Button>

                <Button
                  onClick={resetAuth}
                  variant="outline"
                  className="w-full"
                  data-testid="button-change-number"
                >
                  Change Phone Number
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Extend Window interface for recaptchaVerifier
declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier | null;
  }
}