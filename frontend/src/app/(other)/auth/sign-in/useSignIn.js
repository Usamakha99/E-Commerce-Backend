import { yupResolver } from "@hookform/resolvers/yup";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as yup from "yup";
import { useAuth } from "@/context/AuthContext"; // 👈 USE NEW HOOK
import { useNotificationContext } from "@/context/useNotificationContext";
import httpClient from "@/helpers/httpClient";

const useSignIn = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { saveSession } = useAuth(); // 👈 USE NEW AUTH HOOK
  const [searchParams] = useSearchParams();
  const { showNotification } = useNotificationContext();

  const loginFormSchema = yup.object({
    email: yup.string().email("Please enter a valid email").required("Please enter your email"),
    password: yup.string().required("Please enter your password"),
  });

  const { control, handleSubmit } = useForm({
    resolver: yupResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  const login = handleSubmit(async (values) => {
    setLoading(true);
    
    try {
      // 1. Make API call to login
      const response = await httpClient.post("/api/users/login", values);

      const responseData = response.data;

      // 2. Check if login was successful
      if (responseData.success && responseData.data) {
        
        // 3. Session: JWTs are set as httpOnly cookies by the API; cache user for UI
        const sessionData = {
          token: responseData.data.accessToken,
          refreshToken: responseData.data.refreshToken,
          user: responseData.data.user
        };

        console.log("📦 Session data to save:", sessionData);

        // 4. Save session
        const saveSuccess = saveSession(sessionData);
        
        if (saveSuccess) {
          // 5. Show success message
          showNotification({
            message: `Welcome back, ${responseData.data.user.name}!`,
            variant: "success",
          });

          // 6. Redirect user
          const requested = searchParams.get("redirectTo");
          const redirectTo = requested && /^\/(?![\/\\])/.test(requested) &&
            !/[\\\s]/.test(requested) ? requested : "/dashboard/analytics";
          
          setTimeout(() => {
            navigate(redirectTo, { replace: true });
          }, 500);
        } else {
          throw new Error("Failed to save session");
        }
      } else {
        // Login failed on server
        showNotification({
          message: responseData.error || "Login failed",
          variant: "danger",
        });
      }
    } catch (error) {
      
      let errorMessage = "Login failed. Please try again.";
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      showNotification({
        message: errorMessage,
        variant: "danger",
      });
    } finally {
      setLoading(false);
    }
  });

  return { loading, login, control };
};

export default useSignIn;