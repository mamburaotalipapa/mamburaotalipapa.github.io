Karen’s FreshPalengke v45.60

Fix: Resibo table layout. The previous 65% width rule on the first table cell overrode the four-column layout and squeezed the unit-price and amount columns out of view on narrow screens. v45.60 removes that conflict and fixes the four columns to fit the receipt width: Item, Qty, Presyo, Amount. Both price columns are explicitly kept visible.

No checkout, order, account, or payment logic was changed in this update.
