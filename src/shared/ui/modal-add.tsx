'use client'
import { Button } from "@/shared/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog"
import { JSX } from "react/jsx-runtime"
import { cloneElement, useState, type ReactElement } from "react"

interface Props {
  button?: JSX.Element,
  formBody: ReactElement<{ onSuccess?: () => void }>,
  subTitle?: string,
  title: string,
  open?: boolean,
  onOpenChange?: (open: boolean) => void,
  hideFooter?: boolean,
}

export function ModalAdd({ button, formBody, subTitle, title, onOpenChange, open, hideFooter = false }: Props) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const dialogOpen = isControlled ? open : internalOpen;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isControlled) setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
      <div>
        {
          button && (
            <DialogTrigger render={button} />
          )
        }
        <DialogContent className="sm:max-w-2xl gap-2">
          <DialogHeader>
            <DialogTitle className={'text-xl'}>{title}</DialogTitle>
            {
              subTitle && (
                <DialogDescription>
                  {subTitle}
                </DialogDescription>
              )
            }
          </DialogHeader>
          {cloneElement(formBody, { onSuccess: () => handleOpenChange(false) })}
          {!hideFooter && (
            <DialogFooter className="mt-0">
              <DialogClose render={<Button variant="outline">Cancel</Button>} />
            </DialogFooter>
          )}
        </DialogContent>
      </div>
    </Dialog>
  )
}
