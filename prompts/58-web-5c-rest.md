# One small fault in film/rest.js (only this file)
The full-screen triangle has positions of two numbers, so three.js reports "Computed radius is NaN". Give every corner a third number 0 and item size 3.
