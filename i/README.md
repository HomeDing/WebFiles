# HomeDing Image Folder

This folder contains images for IoT Icons in the SVG format as single files.

## Icons for Elements

In the elements.json file, each defined element will use the icon from the `icons.svg` file:
* When a `extends` attribute is present, the attributes from the referred element
  definition are inherited. This includes the `icon` attribute as well.
* when the `icon` attribute is present the symbol ID will be used.
* when the `icon` attribute is not present the symbol with theelement type will be used.

These icons are specified in the `dist-assets.jsonc` file to be packed.



## Icons for the dist-mini

to be defined.

## Icons for the goding

to be defined.