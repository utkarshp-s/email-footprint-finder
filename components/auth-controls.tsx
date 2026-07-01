"use client";

import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import { LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AuthControls() {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded) {
    return <div className="h-9 w-24 rounded-lg bg-secondary" aria-hidden="true" />;
  }

  return (
    <div className="flex items-center gap-2">
      {isSignedIn ? (
        <UserButton
          appearance={{
            elements: {
              userButtonAvatarBox: "size-9"
            }
          }}
        />
      ) : (
        <>
          <SignInButton mode="modal">
            <Button type="button" variant="outline" size="sm">
              <LogIn />
              Sign in
            </Button>
          </SignInButton>
          <SignUpButton mode="modal">
            <Button type="button" size="sm">
              <UserPlus />
              Sign up
            </Button>
          </SignUpButton>
        </>
      )}
    </div>
  );
}
