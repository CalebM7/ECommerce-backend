import productModel from '../models/productModel.js';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';

// Helper function to upload a file to Cloudinary
const uploadToCloudinary = async (file) => {
  const result = await cloudinary.uploader.upload(file.path, {
    folder: 'Ecommerce-App', // Optional: you can specify a folder in Cloudinary
  });
  // Clean up the file from local disk
  fs.unlinkSync(file.path);
  return result.secure_url;
};

// function for add product
const addProduct = async (req, res) => {
  try {
    const { name, description, price, category, subCategory, sizes, bestseller, date } = req.body;
    const files = req.files;
    
    // Dynamically handle all uploaded image files
    const uploadedFiles = files ? Object.values(files).flat() : [];

    if (uploadedFiles.length === 0) {
        return res.json({ success: false, message: "At least one image is required"});
    }

    // Use Promise.all to upload all files in parallel for better performance
    const uploadPromises = uploadedFiles.map(file => uploadToCloudinary(file));
    const imageUrls = await Promise.all(uploadPromises);
    // console.log('Uploaded Image URLs:', imageUrls);

    const product = new productModel({
      name,
      description,
      price: Number(price),
      category,
      subCategory,
      sizes: sizes.split(','), // Assuming sizes are comma-separated
      bestseller: bestseller === 'true',
      date: Number(date),
      image: imageUrls,
    });

    await product.save();

    res.json({
      success: true,
      message: 'Product Added Successfully',
      product,
    });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: `Error adding product: ${String(error)}`,
    });
  }
};

// function for list product
const listProducts = async (req, res) => {
  try {
    const products = await productModel.find({});
    res.json({
      success: true,
      products,
    });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: error.message,
    });
  }
};

// function for remove product
const removeProduct = async (req, res) => {
    try {
        const { id } = req.body;
        const product = await productModel.findById(id);
        if (!product) {
            return res.json({ success: false, message: "Product not found"})
        }

        // Optional: Delete images from Cloudinary
        for (const imageUrl of product.image) {
            const publicId = imageUrl.split('/').pop().split('.')[0];
            await cloudinary.uploader.destroy(`Ecommerce-App/${publicId}`);
        }

        await productModel.findByIdAndDelete(id);

        res.json({ success: true, message: "Product removed successfully"})
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: `Error removing product: ${error.message}`})
    }
};

// function for single product info
const singleProduct = async (req, res) => {
    try {
        const { id } = req.body;
        const product = await productModel.findById(id);
        if (!product) {
            return res.json({ success: false, message: "Product not found"})
        }
        res.json({ success: true, product})
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: `Error fetching product: ${error.message}`})
    }
};

export { listProducts, addProduct, removeProduct, singleProduct };